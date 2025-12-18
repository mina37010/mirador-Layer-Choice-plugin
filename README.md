# mirador-Layer-Choice-plugin

Mirador 4.x 向けに IIIF Choice レイヤーの切り替え機能だけを抽出したプラグイン群です。
[ProjectMirador/mirador-dl-plugin](https://github.com/ProjectMirador/mirador-dl-plugin) の実装を参考に、
IIIF Choice に関する最小機能のみを利用し、Layer Choice UI / Keyboard Navigation を全面的に再設計しました。
Window メニューのトグルから機能をオンにすると中央バーへ Choice ボタンが追加され、キーボードでもレイヤー／キャンバスを巡回できます。

> 本プロジェクトは Apache License 2.0 の下で公開されている
> [ProjectMirador/mirador-dl-plugin](https://github.com/ProjectMirador/mirador-dl-plugin) をベースに一部コードを再利用し、
> 大幅な設計変更・再実装を行った派生プロジェクトです。
> 本プロジェクトも Apache License 2.0 を継承しています。詳細は [LICENSE](./LICENSE) を参照してください。

---

## 目次

1. [特徴](#特徴)
2. [前提条件](#前提条件)
3. [クイックスタート](#クイックスタート)
4. [Mirador への組み込み](#mirador-への組み込み)
5. [Layer Choice UI](#layer-choice-ui)
6. [キーボード操作](#キーボード操作)
7. [開発 & スクリプト](#開発--スクリプト)
8. [ライセンス](#ライセンス)

---

## 特徴

- **Layer Choice Toggle** — Window メニューに ON/OFF トグルを追加し、**ChoiceControl**のON/OFFを切り替え可能。
- **ChoiceControl** — 画面下部に IIIF Choice レイヤー用の番号ボタンを描画し、`updateLayers` を通して排他可視化を制御。
- **KeyboardNavigationControl** — フォーカス中の Window で方向キーによるキャンバス移動・Choice 巡回を提供。

## 前提条件

- Node.js 18 以上
- npm 9 以上
- Mirador 4.x を利用するアプリケーション

## クイックスタート

```bash
git clone https://github.com/mina37010/mirador-Layer-Choice-plugin
cd mirador-Layer-Choice-plugin
npm install
npm start
```

`npm start` で Vite dev server（`http://localhost:5173`）が立ち上がり、IIIF Choice を含むサンプル manifest がロードされます。

Lint + テストは次のコマンドでまとめて実行できます。

```bash
npm test
```

## Mirador への組み込み

ビルド済みパッケージを npm から導入する場合は default export を、そのままコードベースで利用する場合は `src` エントリを import してください。

```js
import Mirador from 'mirador';
import miradorLayerPlugins from 'mirador-dl-plugin'; // dist 版
// import miradorLayerPlugins from 'mirador-dl-plugin/src'; // 開発時は src 直 import

Mirador.viewer({
  id: 'mirador',
  windows: [{
    loadedManifest: 'https://iiif.io/api/cookbook/recipe/0033-choice/manifest.json',
    layerChoiceActive: true, // 省略すると Toggle ON 時のみ UI を表示
  }],
}, [...miradorLayerPlugins]);
```

Window 設定に `layerChoiceActive: true` を入れると初期状態から Layer Choice UI を有効化できます。個別のプラグインが必要な場合は `choiceControlPlugin` など名前付き export を利用してください。

## Layer Choice UI

- **表示切り替え**: Toggle をオンにした Window では中央バーに各 Choice グループの番号ボタン (1, 2, 3, …) が追加されます。
- **ツールチップ**: 各ボタンは 画像の `label` を Tooltip として表示し、ラベルが無い場合は `Option n` をフォールバック。
- **状態同期**: クリックすると対象グループ内の各レイヤーの `visibility` を排他的に更新し、Mirador 標準 UI での変更も維持されます。
- **リセット**: Toggle をオフにすると標準のレイヤー UI の振る舞いへ戻ります。

## キーボード操作

Layer Choice が有効な Window では下記ショートカットが利用できます。


| キー    | 動作                                           |
| ------- | ---------------------------------------------- |
| ← / → | 表示中のキャンバスを前後に移動                 |
| ↑ / ↓ | 現在のキャンバスに紐づく Choice レイヤーを巡回 |

Window がフォーカスされているときのみ発火し、`updateLayers` の payload は現在の可視状態と差分のみ送信されます。

## 開発 & スクリプト

- `npm start` — Vite dev server を起動（ホットリロード付きのデモアプリ）。
- `npm run build` — `dist/` にライブラリを出力。`npm publish` 前に自動実行されます。
- `npm test` — ESLint + Vitest（Testing Library, happy-dom）をまとめて実行。
- `npm run test:coverage` — Vitest の V8 カバレッジレポートを生成。

主要コンポーネント:

- `src/ChoiceControl.js` — Choice ボタン群の描画とレイヤー更新ロジック。
- `src/KeyboardNavigationControl.js` — キーボードショートカットのハンドリング。
- `src/LayerChoiceToggle.js` — Window メニューにトグルを追加し Window state を更新。
- `src/index.js` — 上記 3 プラグインのエクスポートを一元化。

## ライセンス

[Apache License 2.0](./LICENSE)。オリジナルの [ProjectMirador/mirador-dl-plugin](https://github.com/ProjectMirador/mirador-dl-plugin) と同一ライセンスで配布しています。
