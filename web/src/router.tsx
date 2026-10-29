import { createBrowserRouter } from 'react-router'
import { AppShell, type RouteHandle } from './components/AppShell'
import { ManagersOnly, RequireStaff } from './components/guards'
import BatchesPage from './routes/BatchesPage'
import BookPage from './routes/BookPage'
import ComingSoon from './routes/ComingSoon'
import NotFound from './routes/NotFound'
import RecipePage from './routes/recipe/RecipePage'
import SignInPage from './routes/SignInPage'

// Staff screens are split out so public visitors never download them.
const lazyPage = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({ Component: (await load()).default })

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <BookPage /> },
      { path: 'recipes/:slug', element: <RecipePage /> },
      { path: 'batches', element: <BatchesPage /> },
      { path: 'sign-in', element: <SignInPage /> },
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
              { path: 'recipes/new', element: <ComingSoon title="New recipe" /> },
              { path: 'recipes/:slug/edit', element: <ComingSoon title="Edit recipe" /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
