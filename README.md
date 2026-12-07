# Roger 的作品集網頁

純 HTML＋CSS，沒有框架；外部資源只有 Google Fonts（Archivo Black、Noto Sans TC，離線時退回系統字型）。主頁 `index.html`＋`bold.css`（12-07 大膽版，橘紅配奶白）；舊版名片式留在 `v1.html`＋`style.css`。直接用瀏覽器打開就能看。

## 聯絡 Email

聯絡區已放 rogerlu821201@gmail.com（`index.html` 與 `v1.html` 各一處，換信箱兩處一起改）。

## 發布前要先處理（12-06 Roger 決定）

- ⛔ 目前的 GitHub 帳號與舊信箱都含個人數字，網址也會帶出來：發布前先決定另開 GitHub 帳號，或買自己的網域。
- ⛔ 本資料夾早期的 commit 含舊信箱：推上公開 repo 時用一份不帶舊歷史的新 repo（例如複製檔案到新資料夾重新 git init），不要直接推這份歷史。
- 網頁已設 `noindex`（搜尋引擎不收錄）：只有拿到網址的人看得到；之後要公開被搜尋到再拿掉 `index.html` 第 7 行。
- 內容刻意寫簡單：記帳本只講用起來的效果，客服只講「常見問題自動答、答不了轉真人」，不寫做法與技術，避免被照著做出一樣的東西。改文字時維持。

## 發布步驟（上面處理完才做）

1. 在要用的 GitHub 帳號下新建公開 repo，名稱必須是 `<帳號>.github.io`。
2. 推上 main 分支。
3. 到該 repo 的 Settings → Pages，Source 選 Deploy from a branch，Branch 選 `main`、資料夾 `/ (root)`，儲存。
4. 約一兩分鐘後打開 `https://<帳號>.github.io` 確認。

（`.scratch/` 已在 `.gitignore`，不會被推上去。）

## 截圖怎麼重新產生

需要 Node 22 以上與 Chrome（或 Edge）：

    node scripts/screenshot.mjs

會在 `.scratch/預覽/` 產生手機 390px、桌機 1280px 各淺色、深色共 4 張整頁截圖。
找不到瀏覽器時，把 chrome.exe 路徑當參數傳入。

## 注意

- 記帳本的示意畫面是手寫的 HTML，數字全是編的假資料，沒有用到真實帳本。
- 客服機器人那一段不放公司、商品、客人資料，改文字時請維持。
