# Lean Plate app release

The Capacitor preview packages the current public tools and artwork for Android and iOS. Its generated web assets live in `www/`, with copies in both native projects. The preview keeps logs on the device. The app-store subscription and account screens for production still need native integration and device testing.

## Build the preview

1. From this directory, run `npm run build -- /path/to/updated/website/checkout`.
2. Copy the assets with `npx cap copy android` and `npx cap copy ios`.
3. Use Android Studio with SDK Platform 36 for Android, and Xcode 26 or later for iOS. Both native projects already exist. See [Capacitor 8 environment setup](https://capacitorjs.com/docs/v8/getting-started/environment-setup).

## Store accounts and identity

- The owner completes [Apple Developer Program enrollment](https://developer.apple.com/programs/enroll/) and [Play Console enrollment](https://support.google.com/googleplay/android-developer/answer/6112435), including identity checks and required agreements. Apple treats a sole proprietor as an individual and displays the legal seller name. Set up a dedicated business support contact before entering public store contact details.
- Use a permanent production app identifier when creating the two store listings and adding their app records to Firebase. The current identifiers are for the preview.
- Add native Google and Apple sign-in as appropriate. Use the same Firebase project so an account has the same UID across the website and apps. Link sign-in methods after authenticated account ownership is established. The entitlement service must [verify each Firebase ID token](https://firebase.google.com/docs/auth/admin/verify-id-tokens).

## Subscriptions and submission

- Use Apple In-App Purchase on iOS and Google Play Billing on Android. Keep the website checkout on Razorpay. The backend verifies store purchases and server notifications before it grants or extends Plus. Restore, renewal, expiry and refunds need separate tests on both stores. See [Apple’s App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) and [Google Play’s payments policy](https://support.google.com/googleplay/android-developer/answer/9858738).
- Prepare privacy and data-safety disclosures for the inputs and logs stored by the app. Include account deletion, a support link, store screenshots and review access. Verify submission requirements in each console before creating the first production release.
