#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ ${1:-x86_64/generic} == x86_64/generic ]] || exit 2
export CARGO_TARGET_X86_64_UNKNOWN_LINUX_MUSL_LINKER=rust-lld
cargo build --locked --release --target x86_64-unknown-linux-musl
mkdir -p dist/x86_64/generic
cp target/x86_64-unknown-linux-musl/release/fn-desktop-open dist/x86_64/generic/opener
