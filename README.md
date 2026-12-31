# 肥牛文件管理器

在 fnOS 文件管理器里选择文件，通过「打开方式」交给肥牛桌面。支持视频、音频和图片，支持同类文件多选。当前未注册 PDF。

## 调用与权限

首次打开读取重复的 `path` 查询参数。复用窗口时，仅接收同源父窗口的 `os/app.appMeta` 消息。最多 500 个路径，按选择顺序去重。相同消息 ID 不会重复触发播放。

需要授权时，只请求当前选中的文件。桌面仍会检查调用用户的读取权限、共享目录和播放账号的文件访问能力。请在 fnOS 真机验证右键入口、撤销授权与多选。

## 构建

使用 Rust、Node.js、fnpack 和获授权的 trimjs-web-app 0.4.2 目录。SDK 不随仓库分发。独立包与桌面仓库中的兼容版本共用一个 ID。

```sh
rustup target add x86_64-unknown-linux-musl
node tests/opener.cjs
bash scripts/build.sh
FN_TRIM_SDK=/path/to/trimjs-web-app-0.4.2 bash scripts/package.sh
```

GitHub 仓库为 [dawnings/fn-desktop-file-opener](https://github.com/dawnings/fn-desktop-file-opener)。应用 ID 为 `fn-desktop-open`。 参见[贡献规范](CONTRIBUTING.md)。
