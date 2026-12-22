# Handoff: FE-1, shared Next.js project, routes and layout

| | |
|---|---|
| **Task** | FE-1: Set up the shared Next.js project, routes and layout |
| **Done when** | All five pages load on a preview link |
| **Planned days** | Day 1 |
| **Needs** | Nothing; this is the first task |
| **Unblocks** | FE-2 (shared components), FE-3 (navbar), BE-1 (Supabase and environments) |
| **Status** | In progress: the project is generated and builds; routes, layout and preview link are left |
| **Handoff date** | 2026-12-22 |

## Summary

The Next.js project is generated in the repo root and `npm run build` passes. The home page `/` is still the Next.js sample. The other four pages have folders but no `page.tsx` yet, so they return 404. There is no preview link yet. **Nothing is committed**: every file is still untracked on `main`.

## What is done

- **Folder structure** for the whole plan, each folder tied to a task ID. The tree is in the [README](../README.md#folder-structure).
- **Next.js 16.5** with the App Router, TypeScript, ESLint, Tailwind CSS 4.3, a `src/` folder and the `@/*` import alias.
- **Dependencies installed** (`npm install`, 0 vulnerabilities).
- **Production build** passes (`npm run build`).
- **Design doc stubs** in [docs/](../docs/) for BE-2, DA-1, DA-2, DA-8, DA-10 and DA-11.

### How the project was generated

`create-next-app` can't run in this folder. It takes the package name from the folder name, and npm names can't contain capital letters (`Los-Rios-Hacks`). The project was generated in a temporary folder named `los-rios-hacks` and copied in, without overwriting the existing README:

```bash
npx create-next-app@latest los-rios-hacks --yes --ts --app --src-dir --import-alias "@/*" --use-npm --skip-install --disable-git
```

You don't need to run this again.

## What is left

1. **Commit the current state on a branch.**
   ```bash
   git checkout -b fe-1-setup
   git add .
   git commit -m "FE-1: Generate Next.js project and folder structure"
   ```
   `.gitignore` already keeps out `node_modules/`, `.next/` and every `.env*` file.

2. **Add a placeholder page for each of the four missing routes.** Create these files, each exporting a component that returns a heading with the page name:

   | Route | File to create |
   |---|---|
   | `/sponsor` | `src/app/sponsor/page.tsx` |
   | `/apply` | `src/app/apply/page.tsx` |
   | `/portal` | `src/app/portal/page.tsx` |
   | `/admin` | `src/app/admin/page.tsx` |

   Delete the `.gitkeep` file in each folder once it has a real file. Sign-in checks are **not** part of FE-1: `/apply`, `/portal` and `/admin` stay open until BE-3 and BE-4 land.

3. **Replace the sample home page** in `src/app/page.tsx` with six empty sections. Give each one the `id` the navbar will scroll to (FE-3): `about`, `tracks`, `get-involved`, `faq`, `schedule`, `organizers`. Then delete the sample images in `public/` (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`).

4. **Set up the shared layout** in `src/app/layout.tsx`:
   - Change `metadata` from "Create Next App" to the event name and a one-line description.
   - Leave a spot above `{children}` for the navbar (FE-3) and below it for the footer (FE-9).
   - The Geist fonts and the Tailwind classes are defaults. The theme belongs to the frontend team, so change them freely in FE-2.

5. **Check it locally.**
   ```bash
   npm run dev     # open each of the five routes at http://localhost:3000
   npm run lint
   npm run build   # the route list at the end should show all five pages
   ```

6. **Deploy a preview link** and check that all five pages load there. This is the done-when check. Agree on the host with whoever owns BE-1, since BE-1 sets up "merging to main deploys to the test environment".

7. **Open a pull request** for `fe-1-setup`, add the preview link to it, and set FE-1 to Done in the task plan.

## Open questions

- [ ] **Hosting:** the plan doesn't name a host for the preview and test environment. Vercel is the usual choice for Next.js. Decide with the BE-1 owner.
- [ ] **Tailwind CSS:** `create-next-app` added it by default. The frontend team should confirm it before FE-2 builds the shared components on it, or remove it.
- [ ] **Owner:** FE-1 has no owner in the plan yet.

## Things to know

- **This is Next.js 16.** Some APIs differ from older tutorials. For example, `layout.tsx` uses the `LayoutProps<"/">` type. When in doubt, check the docs shipped in `node_modules/next/dist/docs/`.
- **`AGENTS.md`** holds notes for AI coding tools. `next dev` writes it back if you delete it, so keep it committed.
- **Route groups:** the brackets in `src/app/(auth)/` keep "auth" out of the URL. `/sign-in` lives at `src/app/(auth)/sign-in/page.tsx`.
- **Node.js 20.9 or later** is required. The project was built with Node 24.12 and npm 11.6.
