import { AppProvider, useApp } from './state/AppState'
import { StartScreen } from './screens/StartScreen'
import { HomeScreen } from './screens/HomeScreen'
import { LineScreen } from './screens/LineScreen'
import { QuizScreen } from './screens/QuizScreen'
import { ResultScreen } from './screens/ResultScreen'
import { CollectionScreen } from './screens/CollectionScreen'
import { MakeScreen } from './screens/MakeScreen'
import { PasscodeScreen } from './screens/PasscodeScreen'
import { ParentScreen } from './screens/ParentScreen'
import { PwaUpdater } from './pwa/PwaUpdater'

function Screens() {
  const { state } = useApp()
  switch (state.screen.name) {
    case 'start':
      return <StartScreen />
    case 'home':
      return <HomeScreen />
    case 'line':
      return <LineScreen lineId={state.screen.lineId} focusStationId={state.screen.focusStationId} />
    case 'quiz':
      return <QuizScreen />
    case 'result':
      return <ResultScreen />
    case 'collection':
      return <CollectionScreen />
    case 'make':
      return <MakeScreen />
    case 'passcode':
      return <PasscodeScreen />
    case 'parent':
      return <ParentScreen />
  }
}

function App() {
  return (
    <AppProvider>
      <PwaUpdater />
      <div className="min-h-dvh bg-sky-50 text-slate-800">
        <Screens />
      </div>
    </AppProvider>
  )
}

export default App
