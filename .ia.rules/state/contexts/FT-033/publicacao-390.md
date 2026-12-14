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

Aguardando parecer.
