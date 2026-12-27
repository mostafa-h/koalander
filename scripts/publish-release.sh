#!/bin/sh
# Puts the files in release/ on the repository's Releases page. Used by the "release" job in ci.yml.
# Every commit has a release of its own. A second run of the same commit replaces its files.
set -eu
version=$(node -p "require('./package.json').version")
commit=$(git rev-parse --short=7 HEAD)
tag="v$version-$commit"
set -- release/koalander-"$version-$commit"-*
for system in windows.exe android.apk; do
  [ -f "release/koalander-$version-$commit-$system" ] || { echo "::error::release/ has no $system for $tag."; exit 1; }
done

if gh release view "$tag" > /dev/null 2>&1; then
  gh release upload "$tag" "$@" --clobber
else
  notes=$(mktemp)
  cat > "$notes" <<TEXT
- **Windows:** the file ending in \`-windows.exe\`. It is not signed, so Windows asks before it starts.
- **Android:** the file ending in \`-android.apk\`. Android asks to allow apps from outside its store.

What is new: [CHANGELOG.md](https://github.com/$GITHUB_REPOSITORY/blob/$commit/CHANGELOG.md)
TEXT
  gh release create "$tag" "$@" --target "$(git rev-parse HEAD)" --title "Koalander $version ($commit)" --notes-file "$notes"
  rm -f "$notes"
fi
