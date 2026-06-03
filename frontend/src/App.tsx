import { createBrowserRouter, RouterProvider } from "react-router-dom"
import { Pages } from "./pages"

function App() {
  const router = createBrowserRouter([
    {
      path: "/login",
      element: <Pages.LoginPage />,
    },
    {
      path: "/signup",
      element: <Pages.SignupPage />,
    },
  ])

  return <RouterProvider router={router} />
}

export default App

