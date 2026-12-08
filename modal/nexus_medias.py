# nexus_medias.py — Vidéo et musique de NEXUS AI, sur Modal.
# - Vidéo : Wan 2.2 TI2V 5B (licence Apache 2.0), en 832×480, environ 3 secondes, pour économiser le crédit.
# - Musique : ACE-Step 1.5 (licence MIT), d'après l'exemple officiel de Modal.
# Les cartes graphiques ne tournent que pendant une création, puis s'arrêtent seules après 60 s sans demande.
# Accès privé : seul le relais de Nexus (clé « Proxy Token » de Modal) peut appeler l'API.
#   POST /lancer {type: "video"|"musique", prompt, format?, paroles?, duree?} → {id}
#   GET  /etat?id=…  → {etat: "en_cours"} | {etat: "fini", type, data (base64)} | {etat: "erreur", erreur}
# Installation (faite par GitHub) : modal deploy, puis modal run …::preparer qui télécharge les modèles sans carte graphique.
from pathlib import Path

import modal

app = modal.App("nexus-medias")

# ---------- Vidéo : Wan 2.2 TI2V 5B ----------
WAN = "Wan-AI/Wan2.2-TI2V-5B-Diffusers"
CACHE_VIDEO = "/cache"
cache_video = modal.Volume.from_name("nexus-video-cache", create_if_missing=True)
image_video = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("ffmpeg")
    .uv_pip_install(
        "torch>=2.6,<2.10",
        "diffusers>=0.35,<0.40",
        "transformers>=4.51,<5",
        "accelerate>=1.6",
        "ftfy",
        "sentencepiece",
        "imageio[ffmpeg]",
        "hf_transfer==0.1.9",
    )
    .env({"HF_HOME": CACHE_VIDEO + "/hf", "HF_HUB_ENABLE_HF_TRANSFER": "1"})
)

NEGATIF = (
    "blurry, low quality, distorted, deformed, ugly, bad anatomy, extra limbs, watermark, text, subtitles, "
    "static, still image, worst quality, jpeg artifacts, overexposed"
)


@app.cls(gpu="L40S", image=image_video, volumes={CACHE_VIDEO: cache_video}, scaledown_window=60, timeout=900)
class Video:
    @modal.enter()
    def charger(self):
        import torch
        from diffusers import AutoencoderKLWan, WanPipeline

        vae = AutoencoderKLWan.from_pretrained(WAN, subfolder="vae", torch_dtype=torch.float32)
        self.pipe = WanPipeline.from_pretrained(WAN, vae=vae, torch_dtype=torch.bfloat16).to("cuda")

    @modal.method()
    def generer(self, prompt: str, format: str = "paysage") -> bytes:
        from diffusers.utils import export_to_video

        largeur, hauteur = (480, 832) if format == "portrait" else (832, 480)
        images = self.pipe(
            prompt=prompt,
            negative_prompt=NEGATIF,
            width=largeur,
            height=hauteur,
            num_frames=73,  # 4k+1 images à 24 par seconde ≈ 3 s
            num_inference_steps=30,
            guidance_scale=5.0,
        ).frames[0]
        chemin = "/tmp/video.mp4"
        export_to_video(images, chemin, fps=24)
        return Path(chemin).read_bytes()


# ---------- Musique : ACE-Step 1.5 (exemple officiel Modal) ----------
CKPT = "/opt/ace-step/checkpoints"
LM = "acestep-5Hz-lm-4B"
cache_musique = modal.Volume.from_name("nexus-musique-cache", create_if_missing=True)
image_musique = (
    modal.Image.from_registry("nvidia/cuda:13.0.0-cudnn-devel-ubuntu22.04", add_python="3.12")
    .apt_install("git", "ffmpeg")
    .run_commands("git clone --branch v0.1.6 --depth 1 https://github.com/ace-step/ACE-Step-1.5.git /opt/ace-step")
    .uv_pip_install("/opt/ace-step", "hf_transfer==0.1.9", "torchcodec==0.10.0", "torch~=2.10.0")
    .entrypoint([])
    .env({"ACESTEP_PROJECT_ROOT": "/opt/ace-step", "HF_HUB_ENABLE_HF_TRANSFER": "1"})
)


@app.cls(gpu="L40S", image=image_musique, volumes={CKPT: cache_musique}, scaledown_window=60, timeout=900)
class Musique:
    @modal.enter()
    def charger(self):
        from acestep.handler import AceStepHandler
        from acestep.llm_inference import LLMHandler
        from acestep.model_downloader import ensure_lm_model, ensure_main_model

        ensure_main_model(checkpoints_dir=CKPT)
        ensure_lm_model(model_name=LM, checkpoints_dir=CKPT)
        self.dit = AceStepHandler()
        etat, ok = self.dit.initialize_service(project_root="/opt/ace-step", config_path="acestep-v15-turbo", device="cuda")
        if not ok:
            raise RuntimeError("modèle musique non chargé : " + str(etat))
        self.lm = LLMHandler()
        etat, ok = self.lm.initialize(checkpoint_dir=CKPT, lm_model_path=LM, backend="vllm", device="cuda")
        if not ok:
            raise RuntimeError("modèle de paroles non chargé : " + str(etat))

    @modal.method()
    def generer(self, prompt: str, paroles: str = "", duree: float = 30.0) -> bytes:
        from acestep.inference import GenerationConfig, GenerationParams, generate_music

        params = GenerationParams(caption=prompt, lyrics=paroles or "[Instrumental]", duration=duree, thinking=True)
        config = GenerationConfig(audio_format="mp3", batch_size=1, seeds=None, use_random_seed=True)
        r = generate_music(self.dit, self.lm, params, config, save_dir="/dev/shm")
        if not r.success:
            raise RuntimeError("musique impossible : " + str(r.error))
        return Path(r.audios[0]["path"]).read_bytes()


# ---------- API privée appelée par le relais de Nexus ----------
image_api = modal.Image.debian_slim(python_version="3.12").uv_pip_install("fastapi[standard]")


@app.function(image=image_api)
@modal.concurrent(max_inputs=50)
@modal.asgi_app(requires_proxy_auth=True)
def api():
    import base64

    from fastapi import FastAPI, HTTPException

    web = FastAPI()

    @web.post("/lancer")
    def lancer(d: dict):
        sorte = d.get("type")
        prompt = str(d.get("prompt") or "").strip()[:800]
        if not prompt:
            raise HTTPException(400, "description manquante")
        if sorte == "video":
            appel = Video().generer.spawn(prompt, "portrait" if d.get("format") == "portrait" else "paysage")
        elif sorte == "musique":
            duree = min(max(float(d.get("duree") or 30), 10.0), 60.0)
            appel = Musique().generer.spawn(prompt, str(d.get("paroles") or "")[:3000], duree)
        else:
            raise HTTPException(400, "type inconnu")
        return {"id": appel.object_id, "type": sorte}

    @web.get("/etat")
    def etat(id: str):
        try:
            data = modal.FunctionCall.from_id(id).get(timeout=0)
        except TimeoutError:
            return {"etat": "en_cours"}
        except Exception as e:  # erreur pendant la création : message court, sans détail technique inutile
            return {"etat": "erreur", "erreur": str(e)[:300]}
        return {"etat": "fini", "data": base64.b64encode(data).decode()}

    @web.get("/")
    def sante():
        return {"ok": True, "app": "nexus-medias"}

    return web


# ---------- Téléchargement des modèles (sans carte graphique, une seule fois) ----------
@app.function(image=image_video, volumes={CACHE_VIDEO: cache_video}, timeout=3600)
def preparer_video():
    from huggingface_hub import snapshot_download

    snapshot_download(WAN)
    cache_video.commit()
    return "vidéo prête"


@app.function(image=image_musique, volumes={CKPT: cache_musique}, timeout=3600)
def preparer_musique():
    from acestep.model_downloader import ensure_lm_model, ensure_main_model

    ensure_main_model(checkpoints_dir=CKPT)
    ensure_lm_model(model_name=LM, checkpoints_dir=CKPT)
    cache_musique.commit()
    return "musique prête"


@app.local_entrypoint()
def preparer():
    v, m = preparer_video.spawn(), preparer_musique.spawn()
    print(v.get(), "·", m.get())
