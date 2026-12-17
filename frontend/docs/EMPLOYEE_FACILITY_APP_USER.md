# Android app user (from the Employee Facility form)

The Android attendance-app login is created and managed from the Employee Facility create/edit
form. There is no separate "Add User" page or navigation entry anymore.

- Toggle: `Android app user` inside `src/pages/employee-facility/components/EmployeeFacilityAppUserPanel.jsx`
- Create + edit share the same component (`EmployeeFacilityForm.jsx`); `UpdateEmpFac.jsx` only passes `id`
- Form state and submit logic: `src/pages/employee-facility/hooks/useEmployeeFacilityForm.js`
- Shared credentials/QR popup: `src/pages/users/components/UserCredentialsModal.jsx`
- Pure helpers: `src/pages/users/userOnboardFields.js` (`generatePassword`, `credentialDownloadPairs`)

## Create page

1. Select the employee first — the toggle stays disabled until `employeeId` is set.
2. Turn `Android app user` on. The panel reveals:
   - **Login email** — auto-generated as `firstname.lastname.<emp_id>@gmail.com` from
     `GET /api/v1/onboard-user/email-suggestion`. It is only an app login; it does not need to
     exist in Gmail. Read-only.
   - **Password** — auto-generated (12 unambiguous characters), show/hide, `Generate another password`.
   - **App access** — gates `mobileAppAccess`, on by default.
3. Submit. The facility and the user account are written in one backend transaction
   (`POST /api/v1/empfacility`). If either side fails, neither is saved.
4. The credentials/QR popup opens with the created account; closing it continues to the
   Employee Facility list.

## Edit page

- An employee that already has an account shows the existing login email, an `App access` toggle,
  `Reset password on save`, and `View credentials & QR` (re-fetches
  `GET /api/v1/onboard-user/{userId}/credentials`, so the popup stays printable).
- Turning `Android app user` off sets `mobileAppAccess = 0`: app sign-in is refused
  (`403 Mobile app access is disabled`), the account itself is kept.
- An employee without an account can be given one from the edit form; the same generation rules apply.

## Credentials popup (unchanged)

The printable sheet shows employee name/code, email, password, role, mobile-access state and two
`<QRCode>` blocks from `react-qr-code`. The QR encodes the backend APK redirect, never a GitHub tag:

| Variant | Target | File |
| --- | --- | --- |
| `arm64` | `/app/attendance/arm64` | `app-arm64-v8a-release.apk` |
| `armv7` | `/app/attendance/armv7` | `app-armeabi-v7a-release.apk` |

The same popup is also reachable from the Users table row action `Credentials & QR`.

## Endpoints

| Method | Path | Used by |
| --- | --- | --- |
| `GET` | `/api/v1/onboard-user/email-suggestion?employeeId=` | auto-generated login email |
| `POST` | `/api/v1/empfacility` | facility + app user in one transaction (`appUserEnabled`, `appUserEmail`, `appUserPassword`, `appUserMobileAccess`) |
| `POST` | `/api/v1/empfacility/{id}` | edit: create, toggle access, change email, `appUserResetPassword` |
| `GET` | `/api/v1/onboard-user/{userId}/credentials` | reopen the popup |
| `GET` | `/app/attendance/{abi}` | QR target → `302` to the current APK release |

Payload keys for the app-user block are flat (`appUserEnabled=1`, …) so they travel in the same
`multipart/form-data` body as the facility fields. Submitting without any `appUser*` key keeps the
previous facility behaviour exactly.

## Permissions

| Permission | Gates |
| --- | --- |
| `user.create` | the app-user panel's backend writes, the email-suggestion endpoint, the `Credentials & QR` row action |

`isAdmin` / `isSuperAdmin` bypass as elsewhere.
