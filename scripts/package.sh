#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ ${1:-x86_64/generic} == x86_64/generic ]] || exit 2
out="$PWD/dist/x86_64/generic"
sdk=${FN_TRIM_SDK:-"$PWD/vendor/trimjs-web-app-0.4.2"}
test -f "$sdk/index.js" || { echo "请设置 FN_TRIM_SDK，指向包含 index.js 的 trimjs-web-app 0.4.2 目录" >&2; exit 1; }
stage=$(mktemp -d "$out/stage.XXXXXX")
cp -R fnos/. "$stage/"
cp "$out/opener" "$stage/app/"
mv "$stage/web" "$stage/app/web"
mkdir -p "$stage/app/web/trim"
cp "$sdk/index.js" "$stage/app/web/trim/"
(cd "$stage"; fnpack build --nosign; mv ./*.fpk "$out/")
echo "$stage" > "$out/stage.txt"
