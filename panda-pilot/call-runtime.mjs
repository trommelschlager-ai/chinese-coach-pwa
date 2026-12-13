export const CALL_RUNTIME = Object.freeze({
  "sherpa-onnx-asr.js": "d51ae8e8b756ee5e53423ffada0c9702973f154f561aca7984fe0b12f4060178",
  "sherpa-onnx-wasm-main-asr.js": "78368cb91bc91919d12b5facd50db5af0289538761d3eeaa657cabe23b8d436b",
  "sherpa-onnx-wasm-main-asr.wasm": "62cb6150cb9a0d2c4fdb807aaf3b0b87d739df2b7a697a976a70eb7c9fb7e6f9",
  "sherpa-onnx-wasm-main-asr.data": "97b1a84696659f2c5769211553f508a8624bab0d082026f22dab39164fa9a109",
});
export const CALL_RUNTIME_DIR = "panda-tone-lab-v35/assets/sherpa-runtime/";
export const CALL_RUNTIME_PATHS = Object.keys(CALL_RUNTIME).map(name => CALL_RUNTIME_DIR + name);
