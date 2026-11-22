# SKUNIVERSES Warehouse App

Android mobile application for warehouse box label scanning and inventory management.

## Features

- **Login** - Shared authentication with SKUNIVERSES web platform (username/password)
- **Barcode Scanner** - Real-time Code128 barcode scanning using device camera
- **Box Detail View** - View box contents including SKU, product image, UPC, and picking location
- **Quantity Management** - Update box quantities with +/- controls or direct input
- **Change History** - View complete audit trail of quantity changes per box
- **Manual Search** - Search by Box Number, SKU, or UPC when scanning is not available

## WMS-NEW (v1.1)

After login the app opens the **WMS-NEW work board** (counts per job, today's numbers, things that need attention). Every screen is
built for a PDA with a hardware scanner (the scanner types the code and presses Enter); the **Camera** button is the fallback.

| Tile | What it does | Backend |
|---|---|---|
| Find | Scan anything (order, tracking, SKU / UPC / FNSKU, bin, carton LPN, wave, return) and see what it is | `GET /warehouse/home/scan` |
| Put away | Scan an LPN or product on the dock → suggested bin (pick face, else most stock) → scan the bin | `/warehouse/inbound/putaway/*` |
| Pick | Choose a wave → bin by bin: scan bin, scan product → confirm the pick. Ticks survive closing the app | `/warehouse/wave/*` |
| Restock | One task at a time: take the carton, scan the shelf to confirm, or "Carton not there" | `/warehouse/replen/task/*` |
| Count | One line at a time, recounts first; count twice; blind until the first count | `/warehouse/count/*` |
| Box labels | The previous inventory / box-label lookup | `/hde/*` |

Code: `src/api/wms.ts`, `src/wms/ui.tsx` (screen shell, scan field, camera), `src/screens/wms/*`, shell in `src/screens/WorkspaceScreen.tsx`.
Business errors come back as HTTP 200 with `code ≠ 200`; `wmsApi` turns them into exceptions with the server message.

## Tech Stack

- **React Native 0.84** (TypeScript)
- **react-native-vision-camera** - Camera & barcode scanning
- **Sa-Token** - Authentication (shared with web platform)
- **Axios** - HTTP client with token interceptor
- **AsyncStorage** - Token & credential persistence

## Architecture

```
src/
├── api/
│   ├── client.ts       # Axios instance + Sa-Token interceptor
│   ├── auth.ts         # Login/logout API
│   └── boxLabel.ts     # Box label CRUD operations
├── screens/
│   ├── LoginScreen.tsx  # Username/password login
│   ├── ScannerScreen.tsx # Camera scanner + manual input
│   └── BoxDetailScreen.tsx # Box info + quantity editor
├── components/
│   ├── QuantityEditor.tsx # +/- quantity controls
│   └── SkuCard.tsx       # Product info card with image
├── hooks/useAuth.ts     # Authentication state management
├── storage/tokenStorage.ts # AsyncStorage wrapper
├── types/index.ts       # TypeScript interfaces
└── App.tsx              # Root component & navigation
```

## Backend Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/auth/b/mobile/doLogin` | POST | Mobile login (plaintext password, SM3 hashed server-side) |
| `/hde/boxlabel/smartLoad` | GET | Load box by number/SKU/UPC |
| `/hde/boxlabel/updateQuantity` | POST | Update box quantity |
| `/hde/boxlabel/logs` | GET | Get box change history |
| `/hde/boxlabel/productImage` | GET | Get product main image URL |

## Build

```bash
# Install dependencies
npm install

# Bundle JS
npx react-native bundle --platform android --dev false \
  --entry-file index.js \
  --bundle-output android/app/src/main/assets/index.android.bundle \
  --assets-dest android/app/src/main/res/

# Build release APK
cd android && ./gradlew assembleRelease

# APK output
# android/app/build/outputs/apk/release/app-release.apk
```

## Changelog

### v1.0.0 (2026-03-17)
- Initial release
- Login with SKUNIVERSES shared credentials
- Camera barcode scanning (Code128, EAN-13, QR)
- Box detail view with product image
- Quantity editing (+/-, manual input)
- Change history log
- Manual search by Box#/SKU/UPC
- Pull-to-refresh on box detail
- App icon: SKUNIVERSES logo

### Backend Changes
- Added `MobileAuthController.java` - Mobile login endpoint bypassing SM2 encryption
- Added `productImage` endpoint to `HdeBoxLabelController`
- Added `getProductMainImage()` to `HdeLocalInventoryMapper`
- Updated `GlobalConfigure.java` to whitelist mobile login path

## License

Private - SKUNIVERSES Internal Use
