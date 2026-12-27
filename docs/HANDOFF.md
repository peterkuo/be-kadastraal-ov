# be-kadastraal-ov 接手紀錄

## 專案身分與分層（R130）

- **專案代號 / Slug**：`be-kadastraal-ov`
- **顯示名稱**：BE Onroerende Voorheffing（中文：比利時房產稅 OV 估算）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 `data-region="BE"`（Belgium）
- **版本標記**：`v001 · Beta`（`version.js` 為 `v001`，頁首低調純文字 `v001 · Beta · by TaiOne`）
- **適用語系**：Beta 期採雙語 `[nl, en]`（首選不支援一律回退 `en`）；`#language` 收折於「？」彈窗頂端（R127）；`tools/directory-names.json` 已填齊全部 18 語系名稱並註明適用地區。
- **法規常數（`calc.js` `LAW_META`）**：`region: 'BE'`、`taxYear: '2025-2026'`、`effectiveFrom: '2025-01-01'`、`reviewDue: '2027-01-01'`、`authority: 'Vlaamse Belastingdienst (VLABEL) · Bruxelles Fiscalité · SPW Finances'`。
- **發布狀態**：已完成本機完整驗收、評審團 2.1 閉環與乾淨 `main` 提交，**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**（嚴禁各開發對話各自 `gh repo create` 或等待冷卻）。

## 驗收與評審團 2.1 紀錄

- **獨立唯讀評審團 2.1 最終分數**：**94 / 100（零 P0、零 P1）**
  - 第 1 輪：88 / 100，發現 1 項 P1（`#breakdownSvg` 缺 `preserveAspectRatio="none"` 導致桌機構成條水平置中縮水）與 2 項 P2（`.check-row` 高度調高至 `44px`、`#offline` 樣式與主色統一；`#resetBtn`/編修清除殘留 `#hash` 及 `#sampleBtn` Undo 還原摺疊狀態）。
  - 第 2 輪複驗：修繕後重跑全套硬防線並重拍雙端截圖，複驗達 **94 / 100、零 P0、零 P1** 放行。
- **合規底線燈號**：`R105` Pass（`@media screen` 限縮＋A4 直印）、`R110` Pass（`#moreApps` 僅置於「？」底部）、`R099` Pass（`#sampleBtn`/`#resetBtn` 配 `popover="manual"` `#toastUndo`）、`R053` Pass（純個人試算工具，`#shareBtn` 置於「？」頂端）、`R127` Pass（雙語 `[nl, en]`、`#language` 在「？」頂端、頂列 `44px`）、`R130` Pass（`LAW_META`、`Date.UTC()` `reviewDue` 黃條、雙錨點免責三要素）、`R132` Pass（整數歐分＋`1e-4` 指數化、零尾差守恆、雙欄／雙分頁、減免收折、`@media print` A4 直印）、`R170` Pass（`minmax(0, 1fr)`＋`size="1"`）。
- **自動化硬防線**：
  - `node tools/icons.mjs` → 產製屋形地籍圖示（180/192/512）
  - `node tools/prepare-preview.mjs` → `Preview v001`（`offline.html` 同步）
  - `node --test tools/verify.mjs` → **22/22 Pass**（含 `LAW_META`、`Date.UTC()` 跨期邊界、Art. 518 WIB 92 整數歐元進位、三大區基礎稅率＋opcentiemen 零尾差守恆、子女／謙遜住宅 `€745`／殘障／E-peil／BE HOME 減免、R127/R110/R053 結構檢查、18 語 `directory-names.json` 與離線白名單）
  - `node ../webapp-kit/tools/stability-lint.mjs be-kadastraal-ov --strict` → **0 error(s), 0 warn(s)**
  - `node ../webapp-kit/tools/stability-smoke.mjs be-kadastraal-ov` → **8/8 gates Pass**
- **實機無頭 Edge 雙端實測（已清空暫存截圖）**：
  - 桌機 `1280×800`：`scrollWidth=1265, clientWidth=1265`（0 水平溢位）、`scrollHeight=892`（`shRatio=1.11 ≤ 1.25`）、`headerHeight=44px`
  - 手機 `390×844` 分頁 1（Estimate）：`scrollWidth=390, clientWidth=390`、`scrollHeight=1217`（`shRatio=1.44 ≤ 1.60`）、`headerHeight=44px`
  - 手機 `390×844` 分頁 2（Breakdown & Rules）：`scrollWidth=390, clientWidth=390`、`scrollHeight=844`（`shRatio=1.00`）、`headerHeight=44px`

## 18 語系公開清單一句話簡介草稿（R040）

- `en`: Estimate Belgium's 2025–2026 annual property tax (Onroerende Voorheffing) from KI, indexation, regional base rate, opcentiemen, and reductions offline.
- `zh-TW`: 離線試算比利時 2025–2026 年度房產稅（OV）：依地籍收益 KI、聯邦指數、區基礎稅率、省市附加稅與子女／節能減免即時估算。
- `zh-CN`: 离线试算比利时 2025–2026 年度房产税（OV）：依地籍收益 KI、联邦指数、区基础税率、省市附加税与子女／节能减免即时估算。
- `ja`: ベルギーの年間不動産税（OV／2025–2026年）を地籍所得KI・指数化係数・地域基本税率・地方付加率と各種控除からオフライン試算。
- `ko`: 벨기에 연간 재산세(OV, 2025–2026)를 지적소득 KI·연방 지수·지역 기본세율·지방 부가세율과 다자녀·에너지 감면까지 오프라인으로 계산합니다.
- `es`: Calcula sin conexión el impuesto anual de propiedad en Bélgica (OV 2025–2026) según KI, indexación, tasa regional, opcentiemen y reducciones.
- `pt`: Estime offline o imposto predial anual da Bélgica (OV 2025–2026) a partir do KI, indexação, alíquota regional, opcentiemen e deduções.
- `fr`: Estimez hors ligne le précompte immobilier annuel en Belgique (2025–2026) selon le RC, l'indexation, le taux régional, les additionnels et réductions.
- `de`: Berechnen Sie offline die belgische jährliche Grundsteuer (OV 2025–2026) aus KI, Indexierung, Regionalsatz, Opcentiemen und Ermäßigungen.
- `it`: Calcola offline l'imposta immobiliare annuale in Belgio (OV 2025–2026) da KI, indicizzazione, aliquota regionale, addizionali locali e detrazioni.
- `ru`: Офлайн-расчёт ежегодного налога на недвижимость в Бельгии (OV 2025–2026) по KI, индексу, региональной ставке, местным надбавкам и льготам.
- `tr`: Belçika 2025–2026 yıllık emlak vergisini (OV) KI değeri, endeksleme, bölge oranı, yerel ek vergiler ve indirimlerle çevrimdışı hesaplayın.
- `ar`: احسب ضريبة العقار السنوية في بلجيكا (OV 2025–2026) دون إنترنت من الدخل المساحي والفهرسة والنسبة الإقليمية والإضافات المحلية والتخفيضات.
- `hi`: बेल्जियम का वार्षिक संपत्ति कर (OV 2025–2026) KI, इंडेक्सेशन, क्षेत्रीय दर, स्थानीय उपकर और पारिवारिक/ऊर्जा छूट सहित ऑफ़लाइन अनुमानित करें।
- `bn`: বেলজিয়ামের বার্ষিক সম্পত্তি কর (OV 2025–2026) KI, সূচক, আঞ্চলিক হার, স্থানীয় সারচার্জ ও পরিবার/শক্তি ছাড়সহ অফলাইনে হিসাব করুন।
- `id`: Hitung pajak properti tahunan Belgia (OV 2025–2026) secara luring dari KI, indeksasi, tarif regional, opsen daerah, dan potongan pajak.
- `vi`: Ước tính ngoại tuyến thuế bất động sản hằng năm của Bỉ (OV 2025–2026) từ KI, hệ số chỉ số, thuế suất vùng, phụ thu địa phương và giảm trừ.
- `th`: คำนวณภาษีทรัพย์สินรายปีของเบลเยียม (OV 2025–2026) แบบออฟไลน์จากค่า KI ดัชนี อัตราภูมิภาค ภาษีเพิ่มท้องถิ่น และส่วนลด

## 轉正（摘 Beta）待辦

- 依 `languages.md` 補齊 UI 全 18 語系翻譯（優先補齊比利時官方語 `fr`、`de`）並完成 `PERSONA-QA.md` 黑盒驗收。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T18:58:50.177Z
- **GitHub 儲存庫**：https://github.com/peterkuo/be-kadastraal-ov（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/be-kadastraal-ov/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs be-kadastraal-ov --sync --queue` 投遞至 `webApps` 待合批收錄。
