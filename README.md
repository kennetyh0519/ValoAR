# VALO-CAM // 手機相機特戰射擊 Prototype

透過手機鏡頭遊玩的特戰英豪風格 AR 射擊與多人連線對戰原型：
- **2~6 人多人對戰模式**：支援 **團隊對戰（ATK 攻擊方 vs DEF 防守方）** 與 **多人混戰（FFA 死鬥）**
- **特戰回合制**：可選搶 3 / 5 / 7 勝，每回合 3 秒準備倒數（可換槍）、全體滿血復活、即時擊殺播報與終局 K/D 結算
- **上衣顏色自動目標辨識**：玩家於大廳設定上衣顏色，鏡頭自動依軀幹顏色鎖定對應敵方玩家（亦可手動切換鎖定目標）
- **受擊回饋**：被命中時觸發手機震動、全螢幕紅光閃爍、部位受擊提示（頭／身體／腳）與專屬音效
- **第一人稱手持槍枝**：Vandal / Phantom / Sheriff 與即時 **左手 / 右手切換**
- **特戰準星工作室**：支援原生 Valorant 準星代碼（`0;P;...`）、JSON 與自訂圖片匯入
- **AI 人形三區塊判定 + 位移偏移**：MediaPipe Pose 即時偵測頭／身體／腳，整合手機 IMU 與鏡頭光流位移偵測

## 跨手機連線設定（Firebase Realtime Database）
1. 到 https://console.firebase.google.com/ 建立免費專案
2. 左側「建構 → Realtime Database → 建立資料庫 → **以測試模式啟動**」
3. 複製資料庫網址（例如 `https://xxx-default-rtdb.asia-southeast1.firebasedatabase.app`）或 `firebaseConfig`
4. 貼到 `js/firebase-config.js` 推送至 GitHub Pages（或直接在遊戲大廳貼上後，點「複製邀請連結」傳給朋友即可一鍵加入）

## 手機遊玩注意事項
- 請使用 **Safari（iOS）** 或 **Chrome（Android）** 開啟（避免在 LINE / IG 內建瀏覽器直接打開）
- 首次進入請允許「相機」與「動作與方向感測器」權限
