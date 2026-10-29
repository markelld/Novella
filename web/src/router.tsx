import { createBrowserRouter } from 'react-router'
import { AppShell } from './components/AppShell'
import { ManagersOnly, RequireStaff } from './components/guards'
import NotFound from './routes/NotFound'
import { Placeholder } from './routes/Placeholder'

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Placeholder title="The Book" /> },
      { path: 'recipes/:slug', element: <Placeholder title="Recipe" /> },
      { path: 'batches', element: <Placeholder title="Batches & preps" /> },
      { path: 'sign-in', element: <Placeholder title="Sign in" /> },
      {
        // Staff screens load on demand so public visitors never download them.
        element: <RequireStaff />,
        children: [
          { path: 'inventory', element: <Placeholder title="Inventory" /> },
          { path: 'count', element: <Placeholder title="Count" /> },
          { path: 'account', element: <Placeholder title="Account" /> },
          {
            element: <ManagersOnly />,
            children: [
              { path: 'recipes/new', element: <Placeholder title="New recipe" /> },
              { path: 'recipes/:slug/edit', element: <Placeholder title="Edit recipe" /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
])
