import { createBrowserRouter } from 'react-router'
import { AppShell } from './components/AppShell'
import { ManagersOnly, RequireStaff } from './components/guards'
import NotFound from './routes/NotFound'
import BatchesPage from './routes/BatchesPage'
import BookPage from './routes/BookPage'
import RecipePage from './routes/recipe/RecipePage'

function Placeholder({ title }: { title: string }) {
  return <h1 className="type-display text-[44px]">{title}</h1>
}

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <BookPage /> },
      { path: 'recipes/:slug', element: <RecipePage /> },
      { path: 'batches', element: <BatchesPage /> },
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
