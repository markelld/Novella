import { createBrowserRouter } from 'react-router'
import { AppShell, type RouteHandle } from './components/AppShell'
import { ManagersOnly, RequireStaff } from './components/guards'
import { RouteError } from './components/RouteError'
import { clearReload } from './lib/staleBuild'
import BatchesPage from './routes/BatchesPage'
import BookPage from './routes/BookPage'
import NotFound from './routes/NotFound'
import RecipePage from './routes/recipe/RecipePage'
import SignInPage from './routes/SignInPage'

// Staff screens are split out so public visitors never download them. If a
// deploy has replaced them since the tab opened, RouteError reloads the page.
const lazyPage = (load: () => Promise<{ default: React.ComponentType }>) => async () => {
  const page = await load()
  clearReload()
  return { Component: page.default }
}

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      {
        // Errors render inside the shell, so the header and nav stay put.
        errorElement: <RouteError />,
        children: [
          { index: true, element: <BookPage /> },
          { path: 'recipes/:slug', element: <RecipePage /> },
          { path: 'batches', element: <BatchesPage /> },
          { path: 'sign-in', element: <SignInPage /> },
          { path: 'forgot-password', lazy: lazyPage(() => import('./routes/ForgotPasswordPage')) },
          { path: 'reset-password', lazy: lazyPage(() => import('./routes/ResetPasswordPage')) },
          {
            element: <RequireStaff />,
            children: [
              { path: 'inventory', lazy: lazyPage(() => import('./routes/inventory/InventoryPage')) },
              {
                path: 'inventory/order-sheet',
                element: <ManagersOnly />,
                children: [{ index: true, lazy: lazyPage(() => import('./routes/inventory/OrderSheetPage')) }],
              },
              { path: 'count', lazy: lazyPage(() => import('./routes/count/CountStartPage')) },
              {
                // One hand behind the bar: the count screen brings its own top and bottom bars.
                path: 'count/:id',
                handle: { chrome: false } satisfies RouteHandle,
                lazy: lazyPage(() => import('./routes/count/CountFlowPage')),
              },
              { path: 'account', lazy: lazyPage(() => import('./routes/account/AccountPage')) },
              {
                element: <ManagersOnly />,
                children: [
                  { path: 'recipes/new', lazy: lazyPage(() => import('./routes/recipe/RecipeEditorPage')) },
                  { path: 'recipes/:slug/edit', lazy: lazyPage(() => import('./routes/recipe/RecipeEditorPage')) },
                ],
              },
            ],
          },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
])
