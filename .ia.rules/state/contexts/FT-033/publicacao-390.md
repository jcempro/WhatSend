# Linha 390 — publicação da versão

A linha 390 exige que a tag da release aponte para o commit validado. Este recorte cobre a etapa `Publish GitHub Release` de `.github/workflows/release.yml`, linhas 116 a 134, no checkout de base `840cd6b`.

```sh
release_args=(--target "${{ github.sha }}" --title "$TITLE" --latest)
if [ -f "dist/release-notes.md" ]; then
  notes_args=(-F dist/release-notes.md)
else
  notes_args=(--generate-notes)
fi
if gh release view "$TAG" >/dev/null 2>&1; then
  gh release edit "$TAG" "${release_args[@]}" "${notes_args[@]}"
  gh release upload "$TAG" "$ZIP_PATH" "$VERSION_PATH" --clobber
else
  gh release create "$TAG" "$ZIP_PATH" "$VERSION_PATH" "${release_args[@]}" "${notes_args[@]}"
fi
```

## Evidência sobre a tag

`gh release view` consulta a release. Se ela existe, o workflow edita a publicação e substitui os assets. Caso contrário, solicita sua criação com `--target` apontando para o SHA usado no build. Segundo a ajuda local do GitHub CLI, esse alvo orienta a criação automática de uma tag ausente. O workflow não compara o commit de uma tag existente com o SHA validado.

A CLI auxiliar de publicação recusa tags preexistentes no seu preflight. O disparo manual do workflow não chama esse preflight. O `rev-parse HEAD` na finalização identifica o commit posterior de registro da release. A exigência da linha 390 permanece pendente no caminho de publicação manual. A revisão usou código local e ajuda do CLI, sem publicar ou alterar tags.
