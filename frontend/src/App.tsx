import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout, { RequireRole } from './components/AdminLayout'
import PublicLayout from './components/PublicLayout'
import { ToastProvider } from './components/ui'
import { AuthProvider } from './lib/auth'
import { SettingsProvider } from './lib/settings'
import Account from './pages/admin/Account'
import { AlbumEdit, AlbumList } from './pages/admin/Albums'
import Audit from './pages/admin/Audit'
import Dashboard from './pages/admin/Dashboard'
import Login from './pages/admin/Login'
import { ForgotPassword, ResetPassword } from './pages/admin/PasswordReset'
import MemberDetail from './pages/admin/MemberDetail'
import Members from './pages/admin/Members'
import Messages from './pages/admin/Messages'
import Payments from './pages/admin/Payments'
import Reminders from './pages/admin/Reminders'
import { PostEdit, PostList } from './pages/admin/Posts'
import Settings from './pages/admin/Settings'
import Team from './pages/admin/Team'
import Highlights from './pages/admin/Highlights'
import OurActivities from './pages/public/OurActivities'
import Users from './pages/admin/Users'
import AdminVideos from './pages/admin/Videos'
import About from './pages/public/About'
import Activities from './pages/public/Activities'
import Join from './pages/public/Join'
import MySpace from './pages/public/MySpace'
import Questions from './pages/admin/Questions'
import Requests from './pages/admin/Requests'
import Contact from './pages/public/Contact'
import Home from './pages/public/Home'
import NotFound from './pages/public/NotFound'
import { AlbumPage, Albums } from './pages/public/Photos'
import PostPage from './pages/public/PostPage'
import Videos from './pages/public/Videos'

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route element={<PublicLayout />}>
                <Route index element={<Home />} />
                <Route path="qui-sommes-nous" element={<About />} />
                <Route path="a-propos" element={<Navigate to="/qui-sommes-nous" replace />} />
                <Route path="activites" element={<Activities />} />
                <Route path="activites/:slug" element={<PostPage />} />
                <Route path="nos-activites" element={<OurActivities />} />
                <Route path="photos" element={<Albums />} />
                <Route path="photos/:slug" element={<AlbumPage />} />
                <Route path="videos" element={<Videos />} />
                <Route path="contact" element={<Contact />} />
                <Route path="adhesion" element={<Join />} />
                <Route path="mon-espace" element={<MySpace />} />
                <Route path="*" element={<NotFound />} />
              </Route>

              <Route path="connexion" element={<Login />} />
              <Route path="admin/connexion" element={<Navigate to="/connexion" replace />} />
              <Route path="admin/mot-de-passe-oublie" element={<ForgotPassword />} />
              <Route path="admin/nouveau-mot-de-passe" element={<ResetPassword />} />
              <Route path="admin" element={<AdminLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="compte" element={<Account />} />
                <Route path="membres" element={<RequireRole roles={['tresorier']}><Members /></RequireRole>} />
                <Route path="membres/:id" element={<RequireRole roles={['tresorier']}><MemberDetail /></RequireRole>} />
                <Route path="paiements" element={<RequireRole roles={['tresorier']}><Payments /></RequireRole>} />
                <Route path="rappels" element={<RequireRole roles={['tresorier']}><Reminders /></RequireRole>} />
                <Route path="publications" element={<RequireRole roles={['editeur']}><PostList key="actualite" kind="actualite" /></RequireRole>} />
                <Route path="publications/nouvelle" element={<RequireRole roles={['editeur']}><PostEdit key="actualite" kind="actualite" /></RequireRole>} />
                <Route path="publications/:id" element={<RequireRole roles={['editeur']}><PostEdit key="actualite" kind="actualite" /></RequireRole>} />
                <Route path="evenements" element={<RequireRole roles={['editeur']}><PostList key="activite" kind="activite" /></RequireRole>} />
                <Route path="evenements/nouveau" element={<RequireRole roles={['editeur']}><PostEdit key="activite" kind="activite" /></RequireRole>} />
                <Route path="evenements/:id" element={<RequireRole roles={['editeur']}><PostEdit key="activite" kind="activite" /></RequireRole>} />
                <Route path="albums" element={<RequireRole roles={['editeur']}><AlbumList /></RequireRole>} />
                <Route path="albums/:id" element={<RequireRole roles={['editeur']}><AlbumEdit /></RequireRole>} />
                <Route path="videos" element={<RequireRole roles={['editeur']}><AdminVideos /></RequireRole>} />
                <Route path="accueil" element={<RequireRole roles={['editeur']}><Highlights key="section" placement="section" /></RequireRole>} />
                <Route path="activites" element={<RequireRole roles={['editeur']}><Highlights key="activity" placement="activity" /></RequireRole>} />
                <Route path="bureau" element={<RequireRole roles={['editeur']}><Team /></RequireRole>} />
                <Route path="messages" element={<RequireRole roles={['editeur']}><Messages /></RequireRole>} />
                <Route path="adhesions" element={<RequireRole roles={[]}><Requests /></RequireRole>} />
                <Route path="adhesions/questions" element={<RequireRole roles={[]}><Questions /></RequireRole>} />
                <Route path="utilisateurs" element={<RequireRole roles={[]}><Users /></RequireRole>} />
                <Route path="parametres" element={<RequireRole roles={[]}><Settings /></RequireRole>} />
                <Route path="journal" element={<RequireRole roles={[]}><Audit /></RequireRole>} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </SettingsProvider>
    </BrowserRouter>
  )
}
