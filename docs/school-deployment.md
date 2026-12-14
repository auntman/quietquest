# 学校での提供方法　2026年12月14日調査

現状は学校端末から公開URLを閲覧できないとの報告。遮断製品・規則・許可可能な配信先は未確認。許可が出るまでは学校での試行を行わない。

## 申請に添える内容

校内ICT担当から設置者・教育委員会の管理者へ、対象URL https://auntman.github.io/quietquest/ 、遮断画面の表示内容、時刻、対象の教員端末・組織、授業目的、必要期間を提出する。GitHub全体を許可する必要はない。管理者にフィルタ製品と[ChromeのURL制御](https://support.google.com/chrome/a/answer/7532419?hl=ja)の両方を確認してもらう。更新審査が必要なら版固定の配信を相談する。

教室全体の声量を端末内で判定。音声の録音・保存・送信なし。活動履歴・設定・学級素材は端末内。ページと画像の取得には配信先への通信が発生する。JSONやPNGを出力した場合は学校の保存・廃棄規程を適用。マイク、同一サイトの別ウィンドウ、ローカル保存の許可範囲を明示する。児童名を使わない試験セーブでまず確認する。

## 選択肢

|候補|判断と試験|
|---|---|
|現行Pagesを直接開く|第一候補。固定URLと既存保存領域を維持。管理者による許可が必要。|
|管理者が指定する校内・自治体のHTTPS静的配信|第二候補。候補サービスの契約や料金は未確認。相対パスを維持しJS、CSS、WebP、SVG等を同一オリジンで提供する。v0.8.71 の assets は569ファイル、約18.55 MiB。全体量であり初回通信量ではない。MIME、キャッシュ更新、認証リダイレクト、CSP、画像のPNG化を試す。|
|Google Sites|許可済みURLへのリンク集に適する。埋め込みではマイク・別窓・保存の制限がある。元URLの遮断は解消しない。|
|Apps Script|[WebアプリをデプロイしSitesに埋め込む](https://developers.google.com/apps-script/guides/web)ことは可能。公開対象・実行者・認証を管理者と設定。[HTML Serviceのiframe制約](https://developers.google.com/apps-script/guides/html/restrictions)がある。大量画像の個別サーバー呼出しは遅延・同時実行・保守負担を伴う。一括埋込みは更新・再転送が重い。[実行上限](https://developers.google.com/apps-script/guides/services/quotas)の6分はサーバー処理1回の値で、ブラウザ授業の長さとは異なる。移植・デプロイは行っていない。|

## 許可後の判定手順

1. [マイク](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)は安全なコンテキストと利用許可が必要。埋め込み時には親からの権限委譲も必要。直開きと埋め込みを分け、拒否時の手動操作、終了後の解放を確認する。
2. 空のセーブで獲得、終了、再読込、端末再起動、ログアウト後に復元できるか確認。[IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)はオリジン別。パスもアプリ識別に用いる。移行前に全体JSONを保存し、移行先の空のプロファイルで復元・照合してから切り替える。自動引継ぎは想定しない。
3. 同一ブラウザの投影窓で開始・停止・終了を照合。[BroadcastChannel](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API)は同じストレージ区画が必要。Sites内と外の窓は同じ配信元でも隔離され得る。実際に使う構成で45分間、画面消灯や再接続も試す。

学校の正式許可・実端末・GAS速度は未確認。課金、外部API、別ホストでの公開は未実施。採用前に教師と管理者が判断する。
