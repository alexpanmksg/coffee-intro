# Machine check (AI illustration pipeline, step 1)

Checked Dec 8, 2026. Nothing has been installed yet.

| Item | Result | OK? |
| --- | --- | --- |
| OS | Windows 11 Pro 10.0.26300 | Yes |
| GPU | NVIDIA GeForce RTX 4060, 8 GB (8188 MiB) | Yes: the plan's 8 GB settings apply (SDXL default, batch size 1) |
| NVIDIA driver | 610.88 | Yes, current |
| Free disk | 116 GB on C: (the plan needs about 40 GB) | Yes |
| git | 2.56.0 | Yes |
| Python | 3.12.10 on PATH; 3.13 not installed | Needs Python 3.13 (ComfyUI's recommendation). `uv` is present, so `uv python install 3.13` is the quickest route |
| comfy-cli | Not installed | Step 2 |
| Node.js | 24.20.0 | Yes (for SVGO and the build later) |
