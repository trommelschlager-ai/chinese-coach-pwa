set -eu
source_dir=$(cd "$(dirname "$0")" && pwd)
cd "${RUNNER_TEMP:?}"
mkdir asr-downloads asr-publish
cd asr-downloads
curl -fLsS --retry 2 --max-time 180 'https://github.com/k2-fsa/sherpa-onnx/releases/download/v1.12.36/sherpa-onnx-wasm-simd-v1.12.36-zh-en-asr-zipformer.tar.bz2' -o sherpa.tar.bz2 &
a=$!
curl -fLsS --retry 2 --max-time 120 'https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23.tar.bz2' -o zipformer.tar.bz2 &
b=$!
curl -fLsS --retry 2 --max-time 120 'https://alphacephei.com/vosk/models/vosk-model-small-cn-0.22.zip' -o vosk-model.zip &
c=$!
curl -fLsS --retry 2 --max-time 60 'https://registry.npmjs.org/vosk-browser/-/vosk-browser-0.0.8.tgz' -o vosk.tgz &
e=$!
wait "$a";wait "$b";wait "$c";wait "$e"
sha256sum --check <<'HASH'
23426e578be375af06bf6cd3768668a495272e166375a88242fc8ee8dc21a7f9  sherpa.tar.bz2
2cbd71b640d9c37d3784f29367333a4577b0398b62e9deeed418170b081cba8b  zipformer.tar.bz2
3af8b0e7e0f835ae9d414ce5df580237a3cfb08d586c9fbbb0f7ff29ad5b14ba  vosk-model.zip
fd16fc7e64c935d7a79cf07c8f67d84232b6485376a59144af8a234979a9a4b4  vosk.tgz
HASH
out="${RUNNER_TEMP}/asr-publish"
top=sherpa-onnx-wasm-simd-v1.12.36-zh-en-asr-zipformer
for name in sherpa-onnx-wasm-main-asr.wasm sherpa-onnx-wasm-main-asr.js sherpa-onnx-asr.js; do
 tar -xOjf sherpa.tar.bz2 "./$top/$name" > "$out/$name"
done
tar -xjf zipformer.tar.bz2
python3 "$source_dir/pack.py" "$out" sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23
tar -xOzf vosk.tgz package/dist/vosk.js > "$out/vosk.js"
unzip -q vosk-model.zip
tar --sort=name --mtime=@0 --owner=0 --group=0 -cf - vosk-model-small-cn-0.22 | gzip -n > "$out/model.tar.gz"
cp "$source_dir/ATTRIBUTION.txt" "$out/"
cp "$source_dir/LICENSE" "$out/"
cd "$out"
sha256sum model.tar.gz vosk.js sherpa-onnx-* > SHA256SUMS
git init -q
git add .
git -c user.email=github-actions@users.noreply.github.com -c user.name=github-actions commit -qm 'Publish experimental offline recognizer assets'
git -C "$GITHUB_WORKSPACE" fetch "$out" HEAD
git -C "$GITHUB_WORKSPACE" push origin FETCH_HEAD:refs/heads/panda-lab-asr-models-v1
git rev-parse HEAD >> "$GITHUB_STEP_SUMMARY"
