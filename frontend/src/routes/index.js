import { createBrowserRouter } from 'react-router-dom';
import Login from '../pages/Login';
import Register from '../pages/Register';
import EnfermeiroHome from '../pages/EnfermeiroHome';
import MaqueiroHome from '../pages/MaqueiroHome';
import CadastroUsuario from '../pages/CadastroUsuario';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Login />,
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/register',
    element: <Register />,
  },
  {
    path: '/cadastro',
    element: <CadastroUsuario />,
  },
  {
    path: '/enfermeiro',
    element: <EnfermeiroHome />,
  },
  {
    path: '/maqueiro',
    element: <MaqueiroHome />,
  },
]);