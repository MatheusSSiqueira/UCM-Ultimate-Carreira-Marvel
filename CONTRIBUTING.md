# Contribuição

Instale as dependências de desenvolvimento com `python -m pip install -r requirements-dev.txt` (ou utilize o ambiente em contêiner com `docker compose up --build`).
Antes de enviar uma contribuição, execute na raiz do projeto:

```bash
ruff check app tests scripts && python scripts/check_contrast.py && pytest -q
```
