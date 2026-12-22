import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import './style.css'
import './identity.css'
import './responsive.css'

const root = document.getElementById('root')!
const app = <App />
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
