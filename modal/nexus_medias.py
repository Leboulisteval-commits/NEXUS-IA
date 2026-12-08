# nexus_medias.py — Vidéo et musique de NEXUS AI, sur Modal.
# Deux niveaux, choisis par l'appli selon la demande (ou forcés dans le Studio) :
#   Vidéo  « rapide »  : Wan 2.2 TI2V 5B (Apache 2.0), 1280×704, 5 s par plan, carte L40S. Texte seulement (photo : qualité).
#                        Accéléré par FastWan 2.2 5B (FastVideo, Apache 2.0) : 3 étapes au lieu de 50 (distillation « DMD »).
#                        Si ce modèle ne se charge pas : retour au 5B d'origine en 50 étapes.
#          « qualite » : Wan 2.2 A14B (Apache 2.0), 1280×720, 5 s par morceau, carte H200. T2V, ou I2V pour une photo.
#                        Accéléré par Wan 2.2 Lightning (lightx2v, Apache 2.0) : 4 étapes au lieu de 40, sans « CFG »
#                        (environ 20 fois moins de calcul). Si le module ne se charge pas : retour aux 40 étapes d'origine.
# Les temps (chargement, création, encodage) sont écrits dans les journaux de Modal, lignes « [mesure] ».
#   Musique « rapide »  : ACE-Step 1.5 XL turbo (MIT), 8 étapes.  « qualite » : ACE-Step 1.5 XL sft, 50 étapes. 10 s à 10 min.
# Vidéo longue : en qualité, chaque plan est prolongé morceau par morceau (la dernière image d'un morceau sert de départ
# au suivant) ; plusieurs plans (montage) sont créés EN MÊME TEMPS, puis assemblés.
# En rapide, jamais de plan prolongé ni de photo de départ : FastWan ne respecte pas une image de départ (saut de lumière
# et de couleurs dès la 2e image). Un plan rapide de plus de 5 s devient plusieurs plans de 5 s montés, et une vidéo
# avec photo passe toute en qualité.
# Les cartes graphiques ne tournent que pendant une création, puis s'arrêtent seules après 60 s sans demande.
# Accès privé : seul le relais de Nexus (clé « Proxy Token » de Modal) peut appeler l'API.
#   POST /lancer {type, niveau, format?, plans?:[{prompt, secondes}], image? (base64), caption?, paroles?, langue?, duree?} → {id}
#   GET  /etat?id=…    → {etat: "en_cours"} | {etat: "fini", taille} | {etat: "erreur", erreur}
#   GET  /fichier?id=… → le fichier (video/mp4 ou audio/mpeg)
# Installation (faite par GitHub) : modal deploy, puis modal run …::preparer qui télécharge les modèles sans carte graphique.
import functools
import math
import subprocess
import tempfile
import time
from pathlib import Path

import modal

app = modal.App("nexus-medias")
SECONDES_MORCEAU = 5

# ---------- Vidéo : Wan 2.2 ----------
WAN_5B = "Wan-AI/Wan2.2-TI2V-5B-Diffusers"
WAN_T2V = "Wan-AI/Wan2.2-T2V-A14B-Diffusers"
WAN_I2V = "Wan-AI/Wan2.2-I2V-A14B-Diffusers"
FASTWAN = "FastVideo/FastWan2.2-TI2V-5B-FullAttn-Diffusers"  # seul son « transformer » sert (le reste vient du 5B)
FASTWAN_SIGMAS = [1.0, 0.757, 0.522]  # pas de débruitage de FastWan (1000, 757, 522)
LIGHTNING = "lightx2v/Wan2.2-Lightning"
LIGHTNING_DOSSIER = {False: "Wan2.2-T2V-A14B-4steps-lora-rank64-Seko-V2.0",  # texte → vidéo (version testée avec diffusers)
                     True: "Wan2.2-I2V-A14B-4steps-lora-rank64-Seko-V1"}  # photo → vidéo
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
        "peft>=0.17",  # nécessaire aux modules Lightning
        "ftfy",
        "sentencepiece",
        "imageio[ffmpeg]",
        "pillow",
        "hf_transfer==0.1.9",
    )
    .env({"HF_HOME": CACHE_VIDEO + "/hf", "HF_HUB_ENABLE_HF_TRANSFER": "1"})
)

NEGATIF = (
    "blurry, low quality, distorted, deformed, ugly, bad anatomy, extra limbs, watermark, text, subtitles, "
    "static, still image, worst quality, jpeg artifacts, overexposed, washed out colors"
)


def _taille(format: str, large: int, haut: int):
    return (haut, large) if format == "portrait" else (large, haut)


def _image_depart(png: bytes, largeur: int, hauteur: int):
    import io

    from PIL import Image, ImageOps

    return ImageOps.fit(Image.open(io.BytesIO(png)).convert("RGB"), (largeur, hauteur), Image.Resampling.LANCZOS)


def _mp4(images, fps: int) -> bytes:
    from diffusers.utils import export_to_video

    with tempfile.TemporaryDirectory() as d:
        chemin = Path(d) / "v.mp4"
        export_to_video(images, str(chemin), fps=fps)
        return chemin.read_bytes()


def _mesure(quoi: str, t0: float, detail: str = ""):
    print(f"[mesure] {quoi} : {time.perf_counter() - t0:.0f} s {detail}".rstrip(), flush=True)


def _demarrage_sur(charger):
    """Une erreur au démarrage (mémoire, téléchargement…) est gardée et renvoyée à la création, au lieu de faire
    redémarrer la carte graphique en boucle (chaque redémarrage est facturé)."""

    @functools.wraps(charger)
    def f(self):
        t0 = time.perf_counter()
        try:
            self.panne = None
            charger(self)
            _mesure("chargement " + type(self).__name__, t0)
        except Exception as e:  # noqa: BLE001
            self.panne = f"{type(e).__name__}: {e}"[:300]

    return f


def _verifier(self):
    if getattr(self, "panne", None):
        raise RuntimeError("le modèle n'a pas pu démarrer : " + self.panne)


def _planificateur_dmd():
    """Échantillonnage de FastWan : à chaque pas, image prédite puis bruit frais au niveau suivant (comme FastVideo)."""
    from diffusers import FlowMatchEulerDiscreteScheduler

    class Dmd(FlowMatchEulerDiscreteScheduler):
        def set_timesteps(self, num_inference_steps=None, device=None, **kw):
            super().set_timesteps(sigmas=FASTWAN_SIGMAS, device=device)

    return Dmd(num_train_timesteps=1000, shift=1.0, stochastic_sampling=True)


@app.cls(gpu="L40S", image=image_video, volumes={CACHE_VIDEO: cache_video}, scaledown_window=60, timeout=3600)
class VideoRapide:
    photo: bool = modal.parameter(default=False)  # False : texte → vidéo ; True : photo → vidéo (même modèle TI2V 5B)

    @modal.enter()
    @_demarrage_sur
    def charger(self):
        import torch
        from diffusers import AutoencoderKLWan, WanImageToVideoPipeline, WanPipeline

        vae = AutoencoderKLWan.from_pretrained(WAN_5B, subfolder="vae", torch_dtype=torch.float32)
        classe = WanImageToVideoPipeline if self.photo else WanPipeline  # un seul pipeline par carte : la mémoire suffit
        self.fast = False
        extra = {}
        try:
            from diffusers import WanTransformer3DModel

            extra["transformer"] = WanTransformer3DModel.from_pretrained(FASTWAN, subfolder="transformer",
                                                                         torch_dtype=torch.bfloat16)
            self.fast = True
        except Exception as e:  # noqa: BLE001 — la vidéo reste possible, en 50 étapes
            print(f"[mesure] FastWan non chargé, 50 étapes : {type(e).__name__}: {e}"[:400], flush=True)
        self.pipe = classe.from_pretrained(WAN_5B, vae=vae, torch_dtype=torch.bfloat16, **extra).to("cuda")
        self.pipe.vae.enable_tiling()  # 720p × 121 images : décodage par tuiles, sinon la mémoire de la carte déborde
        if self.fast:
            self.pipe.scheduler = _planificateur_dmd()

    @modal.method()
    def generer(self, prompt: str, format: str = "paysage", image: bytes | None = None) -> bytes:
        _verifier(self)
        largeur, hauteur = _taille(format, 1280, 704)
        reglage = (dict(num_inference_steps=len(FASTWAN_SIGMAS), guidance_scale=1.0) if self.fast else
                   dict(num_inference_steps=50, guidance_scale=5.0))
        commun = dict(prompt=prompt, negative_prompt=NEGATIF, width=largeur, height=hauteur, num_frames=121, **reglage)
        if self.photo:
            commun["image"] = _image_depart(image, largeur, hauteur)
        t0 = time.perf_counter()
        images = self.pipe(**commun).frames[0]
        _mesure("création VideoRapide", t0, f"({reglage['num_inference_steps']} étapes)")
        t0 = time.perf_counter()
        mp4 = _mp4(images, 24)
        _mesure("encodage", t0)
        return mp4


@app.cls(gpu="H200", memory=131072, image=image_video, volumes={CACHE_VIDEO: cache_video}, scaledown_window=60,
         timeout=3600)
class VideoQualite:
    photo: bool = modal.parameter(default=False)  # False : texte → vidéo (T2V A14B) ; True : photo → vidéo (I2V A14B)

    @modal.enter()
    @_demarrage_sur
    def charger(self):
        import torch
        from diffusers import AutoencoderKLWan, WanImageToVideoPipeline, WanPipeline

        depot = WAN_I2V if self.photo else WAN_T2V
        vae = AutoencoderKLWan.from_pretrained(depot, subfolder="vae", torch_dtype=torch.float32)
        classe = WanImageToVideoPipeline if self.photo else WanPipeline
        # Carte H200 (141 Go) : les deux experts de 14 milliards restent sur la carte (avec une H100, ils devaient passer
        # à tour de rôle par la mémoire de l'ordinateur : 26 min pour 5 s de vidéo)
        self.pipe = classe.from_pretrained(depot, vae=vae, torch_dtype=torch.bfloat16).to("cuda")
        self.pipe.vae.enable_tiling()
        # Lightning : un module par expert (bruit fort → transformer, bruit faible → transformer_2)
        self.eclair = False
        try:
            dossier = LIGHTNING_DOSSIER[self.photo]
            self.pipe.load_lora_weights(LIGHTNING, weight_name=dossier + "/high_noise_model.safetensors",
                                        adapter_name="eclair")
            self.pipe.load_lora_weights(LIGHTNING, weight_name=dossier + "/low_noise_model.safetensors",
                                        adapter_name="eclair_2", load_into_transformer_2=True)
            self.eclair = True
        except Exception as e:  # noqa: BLE001 — la vidéo reste possible, en 40 étapes
            print(f"[mesure] Lightning non chargé, 40 étapes : {type(e).__name__}: {e}"[:400], flush=True)

    @modal.method()
    def generer(self, prompt: str, format: str = "paysage", image: bytes | None = None) -> bytes:
        _verifier(self)
        largeur, hauteur = _taille(format, 1280, 720)
        reglage = (dict(num_inference_steps=4, guidance_scale=1.0, guidance_scale_2=1.0) if self.eclair else
                   dict(num_inference_steps=40, guidance_scale=4.0, guidance_scale_2=3.0))
        commun = dict(prompt=prompt, negative_prompt=NEGATIF, width=largeur, height=hauteur, num_frames=81, **reglage)
        if self.photo:
            commun["image"] = _image_depart(image, largeur, hauteur)
        t0 = time.perf_counter()
        images = self.pipe(**commun).frames[0]
        _mesure("création VideoQualite", t0, f"({reglage['num_inference_steps']} étapes)")
        t0 = time.perf_counter()
        mp4 = _mp4(images, 16)
        _mesure("encodage", t0)
        return mp4


def _derniere_image(mp4: bytes) -> bytes:
    with tempfile.TemporaryDirectory() as d:
        (Path(d) / "v.mp4").write_bytes(mp4)
        subprocess.run(["ffmpeg", "-v", "error", "-sseof", "-0.1", "-i", "v.mp4", "-frames:v", "1", "-update", "1",
                        "fin.png"], cwd=d, check=True)
        return (Path(d) / "fin.png").read_bytes()


def _assembler(clips: list[bytes], sauter_premiere: bool) -> bytes:
    """Colle les clips bout à bout (réencodés : lecture sur tous les téléphones). sauter_premiere : la 1re image d'un
    morceau prolongé est la dernière du précédent, on la retire pour éviter un arrêt sur image."""
    if len(clips) == 1:
        return clips[0]
    with tempfile.TemporaryDirectory() as d:
        entrees, filtres = [], []
        for i, c in enumerate(clips):
            (Path(d) / f"{i}.mp4").write_bytes(c)
            entrees += ["-i", f"{i}.mp4"]
            filtres.append(f"[{i}:v]" + ("trim=start_frame=1,setpts=PTS-STARTPTS," if sauter_premiere and i else "")
                           + f"format=yuv420p[v{i}]")
        graphe = ";".join(filtres) + ";" + "".join(f"[v{i}]" for i in range(len(clips))) + \
            f"concat=n={len(clips)}:v=1:a=0[out]"
        subprocess.run(["ffmpeg", "-v", "error", *entrees, "-filter_complex", graphe, "-map", "[out]", "-c:v", "libx264",
                        "-crf", "18", "-preset", "medium", "-movflags", "+faststart", "fin.mp4"], cwd=d, check=True)
        return (Path(d) / "fin.mp4").read_bytes()


@app.function(image=image_video, timeout=6 * 3600)
def plan_video(prompt: str, secondes: float, format: str, niveau: str, image: bytes | None = None) -> bytes:
    """Un plan : un ou plusieurs morceaux de 5 s, chacun partant de la dernière image du précédent."""
    clips, depart = [], image
    for _ in range(max(1, math.ceil(secondes / SECONDES_MORCEAU))):
        gpu = (VideoQualite if niveau == "qualite" else VideoRapide)(photo=bool(depart))
        clips.append(gpu.generer.remote(prompt, format, depart))
        depart = _derniere_image(clips[-1])
    return _assembler(clips, sauter_premiere=True)


@app.function(image=image_video, timeout=12 * 3600)
def video(plans: list[dict], format: str, niveau: str, image: bytes | None = None) -> bytes:
    """Tous les plans en même temps (une carte graphique chacun), puis le montage."""
    if image is not None:
        niveau = "qualite"  # seule la qualité respecte la photo de départ
    args = []
    for i, p in enumerate(plans):
        prompt, secondes = str(p["prompt"]), float(p.get("secondes") or SECONDES_MORCEAU)
        if niveau == "rapide":  # plans de 5 s, créés en même temps
            args += [(prompt, SECONDES_MORCEAU, format, niveau, None)] * max(1, math.ceil(secondes / SECONDES_MORCEAU))
        else:
            args.append((prompt, secondes, format, niveau, image if i == 0 else None))
    return _assembler(list(plan_video.starmap(args)), sauter_premiere=False)


# ---------- Musique : ACE-Step 1.5 XL ----------
CKPT = "/opt/ace-step/checkpoints"
LM = "acestep-5Hz-lm-4B"
DIT = {"rapide": ("acestep-v15-xl-turbo", 8), "qualite": ("acestep-v15-xl-sft", 50)}
cache_musique = modal.Volume.from_name("nexus-musique-cache", create_if_missing=True)
image_musique = (
    modal.Image.from_registry("nvidia/cuda:13.0.0-cudnn-devel-ubuntu22.04", add_python="3.12")
    .apt_install("git", "ffmpeg")
    .run_commands("git clone --branch v0.1.6 --depth 1 https://github.com/ace-step/ACE-Step-1.5.git /opt/ace-step")
    .uv_pip_install("/opt/ace-step", "hf_transfer==0.1.9", "torchcodec==0.10.0", "torch~=2.10.0")
    .entrypoint([])
    .env({"ACESTEP_PROJECT_ROOT": "/opt/ace-step", "HF_HUB_ENABLE_HF_TRANSFER": "1"})
)


def _modeles_musique():
    from acestep.model_downloader import ensure_dit_model, ensure_lm_model, ensure_main_model

    ensure_main_model(checkpoints_dir=CKPT)  # VAE, encodeur de texte (communs)
    ensure_lm_model(model_name=LM, checkpoints_dir=CKPT)
    for nom, _ in DIT.values():
        ensure_dit_model(nom, checkpoints_dir=CKPT)


@app.cls(gpu="L40S", image=image_musique, volumes={CKPT: cache_musique}, scaledown_window=60, timeout=3600)
class Musique:
    niveau: str = modal.parameter(default="rapide")

    @modal.enter()
    @_demarrage_sur
    def charger(self):
        from acestep.handler import AceStepHandler
        from acestep.llm_inference import LLMHandler

        _modeles_musique()
        self.dit = AceStepHandler()
        etat, ok = self.dit.initialize_service(project_root="/opt/ace-step", config_path=DIT[self.niveau][0], device="cuda")
        if not ok:
            raise RuntimeError("modèle musique non chargé : " + str(etat))
        self.lm = LLMHandler()
        etat, ok = self.lm.initialize(checkpoint_dir=CKPT, lm_model_path=LM, backend="vllm", device="cuda")
        if not ok:
            raise RuntimeError("modèle de paroles non chargé : " + str(etat))

    @modal.method()
    def generer(self, caption: str, paroles: str = "", duree: float = 60.0, langue: str = "unknown") -> bytes:
        from acestep.inference import GenerationConfig, GenerationParams, generate_music

        _verifier(self)

        params = GenerationParams(caption=caption[:512], lyrics=(paroles or "[Instrumental]")[:4096],
                                  instrumental=not paroles, vocal_language=langue or "unknown", duration=duree,
                                  inference_steps=DIT[self.niveau][1], thinking=True)
        config = GenerationConfig(audio_format="mp3", mp3_bitrate="192k", batch_size=1, seeds=None,
                                  use_random_seed=True)
        with tempfile.TemporaryDirectory(dir="/dev/shm") as d:
            r = generate_music(self.dit, self.lm, params, config, save_dir=d)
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

    from fastapi import FastAPI, HTTPException, Response

    web = FastAPI()

    def resultat(id: str):
        """None tant que la création tourne ; sinon le fichier (ou l'erreur levée par la création)."""
        try:
            return modal.FunctionCall.from_id(id).get(timeout=0)
        except TimeoutError:
            return None

    @web.post("/lancer")
    def lancer(d: dict):
        sorte, niveau = d.get("type"), "qualite" if d.get("niveau") == "qualite" else "rapide"
        if sorte == "video":
            plans = [p for p in (d.get("plans") or []) if str(p.get("prompt") or "").strip()]
            if not plans and str(d.get("prompt") or "").strip():
                plans = [{"prompt": d["prompt"], "secondes": d.get("duree") or SECONDES_MORCEAU}]
            if not plans:
                raise HTTPException(400, "description manquante")
            image = base64.b64decode(d["image"]) if d.get("image") else None
            appel = video.spawn(plans, "portrait" if d.get("format") == "portrait" else "paysage", niveau, image)
        elif sorte == "musique":
            caption = str(d.get("caption") or d.get("prompt") or "").strip()
            if not caption:
                raise HTTPException(400, "description manquante")
            duree = min(max(float(d.get("duree") or 60), 10.0), 600.0)  # bornes du modèle
            appel = Musique(niveau=niveau).generer.spawn(caption, str(d.get("paroles") or ""), duree,
                                                         str(d.get("langue") or "unknown"))
        else:
            raise HTTPException(400, "type inconnu")
        return {"id": appel.object_id, "type": sorte}

    @web.get("/etat")
    def etat(id: str):
        try:
            data = resultat(id)
        except Exception as e:  # erreur pendant la création : message court
            return {"etat": "erreur", "erreur": str(e)[:300]}
        return {"etat": "en_cours"} if data is None else {"etat": "fini", "taille": len(data)}

    @web.get("/fichier")
    def fichier(id: str):
        data = resultat(id)
        if data is None:
            raise HTTPException(409, "pas encore prêt")
        mime = "video/mp4" if data[4:8] == b"ftyp" else "audio/mpeg"
        return Response(content=data, media_type=mime)

    @web.get("/")
    def sante():
        return {"ok": True, "app": "nexus-medias"}

    return web


# ---------- Téléchargement des modèles (sans carte graphique, une seule fois) ----------
@app.function(image=image_video, volumes={CACHE_VIDEO: cache_video}, timeout=3 * 3600)
def preparer_video(depot: str):
    from huggingface_hub import snapshot_download

    if depot == FASTWAN:
        snapshot_download(depot, allow_patterns=["transformer/*"])
    elif depot == LIGHTNING:
        snapshot_download(depot, allow_patterns=[d + "/*_noise_model.safetensors" for d in LIGHTNING_DOSSIER.values()])
    else:
        snapshot_download(depot)
    cache_video.commit()
    return depot.split("/")[-1] + " prêt"


@app.function(image=image_musique, volumes={CKPT: cache_musique}, timeout=3 * 3600)
def preparer_musique():
    _modeles_musique()
    cache_musique.commit()
    return "musique prête"


@app.local_entrypoint()
def preparer():
    appels = [preparer_video.spawn(d) for d in (WAN_5B, FASTWAN, WAN_T2V, WAN_I2V, LIGHTNING)] + [preparer_musique.spawn()]
    print(" · ".join(a.get() for a in appels))
