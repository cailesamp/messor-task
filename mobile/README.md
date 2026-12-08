# Taskflow Mobile

Native React Native app built with Expo, sharing the Supabase backend with the Vue web app at `../messor-tasks/`.

- **Data layer:** Supabase anonymous auth + per-user `tasks` table (same project as the web app)
- **UI:** React Native primitives (no WebView), light theme matching web tokens
- **Cache:** AsyncStorage for instant boot; Supabase is source of truth
- **Features:** add/edit/delete (with Undo toast), filter (All/Active/Done), search, sort (newest/oldest/due/priority), checkbox toggle

## Run in Expo Go

1. Install **Expo Go** on your phone (App Store / Play Store).
2. Put phone + laptop on the same WiFi.
3. From this folder:
   ```
   npm start
   ```
4. Scan the QR:
   - **iOS**: Camera app
   - **Android**: Expo Go's "Scan QR code"

The app signs in anonymously on first launch (one tap, no UI) and reads/writes to Supabase with RLS.

## Env

`.env` is gitignored and holds:

```
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
```

Both must be the **publishable** (safe-for-client) values — never the `sb_secret_` key.

## Project layout

```
App.js                              SafeAreaProvider + root
src/
  theme.js                          Shared color/space/radius/font tokens
  lib/
    supabase.js                     Client + ensureAnonymousSession(), AsyncStorage auth adapter
    schema.js                       validateTasksFile + blankTask (ported from web)
    id.js                           newId via expo-crypto
  hooks/
    useTasks.js                     Reactive state + CRUD + visible (filter+search+sort)
    useSupabaseSync.js              Anon auth + initial fetch + write-through CRUD
  components/
    TaskInput.js                    Title + description + priority + due date + Add
    TaskItem.js                     Row with checkbox, meta chips, Edit/Delete
    TaskFilters.js                  Tabs + search + sort
    TaskList.js                     FlatList + empty state
    TaskEditModal.js                Modal full-edit form
    NotificationBar.js              Top toast stack with Undo action
  screens/
    HomeScreen.js                   Composes everything
```

## Build standalone binaries

```
npx eas build --platform android
npx eas build --platform ios
```

Needs an Expo account + EAS Build credits.
