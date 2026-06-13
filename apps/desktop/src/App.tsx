import { getCurrentWindow } from '@tauri-apps/api/window';
import { PetWindow } from './components/PetWindow';
import { SettingsWindow } from './components/SettingsWindow';
import './styles/global.css';

export default function App() {
  const label = getCurrentWindow().label;
  document.body.className = label === 'settings' ? 'settings-window' : 'pet-window';

  if (label === 'settings') {
    return <SettingsWindow />;
  }

  return <PetWindow />;
}
