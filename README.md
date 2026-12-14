<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# CJ Church

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

1. Install dependencies with `npm install`.
2. Start the development server with `npm run dev`.
3. Check types with `npm run lint` and create a web build with `npm run build`.

### Address Location Suggestions (Country State City API)

The signup and new-member forms use the Country State City API to suggest countries, states/provinces, and cities. Street address remains manual because the API does not provide street-level address autocomplete. Postal code is also entered manually; postcode search is available only on Starter and higher API plans.

1. Create an API key at [Country State City API](https://app.countrystatecity.in/api-keys).
2. For local testing on the Firebase Spark plan, save the key in the git-ignored `.env.local` file as `CSC_API_KEY=your_key`. The Vite development server proxies the requests so the key is not included in browser code.
3. For production, ensure the Firebase project is on the Blaze plan, which is required to deploy Cloud Functions, and store the key in Firebase Secret Manager:
   ```powershell
   npx firebase-tools functions:secrets:set CSC_API_KEY --project cjtv-830d0
   ```
4. Deploy the callable lookup function:
   ```powershell
   npx firebase-tools deploy --only functions --project cjtv-830d0
   ```

The callable function caches location results and limits requests per client IP. If the API key or service is unavailable, users can still enter location fields manually.

## Android and iOS shells

The project uses Capacitor to package the web app. The configured app ID (`org.cjchurch.app`) is a placeholder and must be replaced with the church's permanent, unique application ID before release.

1. Build the web app and synchronize native projects with `npm run mobile:sync`.
2. Open Android Studio with `npm run mobile:android` and build/sign the Android app there.
3. On macOS with Xcode installed, open the iOS project with `npm run mobile:ios` and build/sign it there.

The native projects also require Firebase's Android and iOS app registrations and platform-specific configuration files. Google sign-in, app identifiers, signing credentials, and OAuth redirect handling must be configured and tested separately for each platform before distribution.

## Authentication and role administration

Enable the Email/Password provider in Firebase Console under Authentication → Sign-in method to allow the super admin and provisioned field operators to sign in with email and password. Ordinary church members do not need Firebase Auth accounts to be listed or have directory roles assigned. Coordinator and missionary accounts are separate operator accounts.

The app is configured for the Firebase project `cjtv-830d0` and its `default` Firestore database. Enable the required Authentication providers and create the super admin account in this project; accounts and Firestore data in the former project are not transferred automatically.

The Claims & RBAC Console manages role assignments in Firestore. Super admins can create/remove territories, appoint coordinators, and assign each coordinator multiple territories. Creating a Global Coordinator from the admin dashboard uses a secondary Firebase Auth session to create the account without signing out the super admin, then writes the member, role, territory, and coordinator records to Firestore. A strong temporary password is shown once; it is not emailed or saved in Firestore or browser storage. Share it securely and have the coordinator change it after signing in.

Coordinators can add missionaries from 1B Harvest Operations and assign them only to the coordinator's own regions. This creates a separate FIELD_WORKER Auth account and role record, not a church-directory member. Its temporary password is displayed once and is not emailed or stored in Firestore/browser storage. Missionaries can register newly saved souls as reports in `soul_harvests`; their reports are pending coordinator review, while coordinators can review reports in their assigned regions and super admins can review globally. Reports are not added to the church-member directory. The Messages tab provides a private in-app conversation for each missionary, region, and selected coordinator; coordinators publish their region contact listing when they sign in, and can receive and reply to conversations for their assigned regions. Removing a region clears it from active coordinator/missionary assignments but retains historical reports and member records.

```powershell
npx firebase-tools deploy --only firestore:rules,firestore:indexes --project cjtv-830d0
```

Member assignments are stored in `member_roles` documents keyed by the member record ID. `user_roles` records keyed by normalized email let a signed-in account receive its assigned role; Firestore rules use that role for access checks. Archiving removes both active role records.

Coordinators can access 1B Harvest Operations, the Member Directory, and their missionary message inbox; missionaries can access 1B Harvest Operations and message coordinators assigned to each of their regions. In Claims & RBAC, the super admin can assign an existing directory user the COORDINATOR role with one or more regions. Saving this role also appoints the directory member as a Global Coordinator and adds them to the Global Coordinators roster. Changing their role away from COORDINATOR removes that appointment. Directory records created by a coordinator are stored in Firestore with that coordinator and region, and coordinators can list or update only records they added in their assigned regions. Their directory is limited to staff, 300k workers, discipleship workers, and ordained leaders.

Deploy the Firestore rules after changing coordinator, missionary, or harvest access. In PowerShell, quote the `--only` selector:

To grant the initial super admin claim, run `node grant-admin.cjs "USER UID INSIDE FIREBASE"` with Firebase Admin credentials configured.

## Release status

Online giving and bookstore checkout are intentionally disabled until a real payment provider is integrated and its server-side payment verification is deployed. The current app still uses sample content and browser-local storage for most records; it is not yet a shared production church database. Coordinator-created directory records and new soul-harvest reports are stored in Firestore, but existing sample and local records are not automatically migrated. The deployment map and squad metrics remain sample content. Do not treat sample member, event, or transaction data as real records. Configure and verify Firebase Auth, deploy Firestore rules, role provisioning, and production data migration before inviting users.
# cjtv
