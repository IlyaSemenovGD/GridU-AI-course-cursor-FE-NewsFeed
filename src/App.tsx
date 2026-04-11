import { AuthProvider } from './context/AuthProvider'
import { SocialFeed } from './components/social'

function App() {
  return (
    <AuthProvider>
      <SocialFeed />
    </AuthProvider>
  )
}

export default App
