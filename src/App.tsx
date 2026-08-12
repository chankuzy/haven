import { useMemo, useState } from 'react'
import { useLocalStorage } from './hooks/useLocalStorage'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { Congregation, DraftNeedPost, NeedCategory, NeedPost } from './types'
import { SEED_POSTS } from './seed'
import Header from './components/Header'
import FilterBar from './components/FilterBar'
import PostCard from './components/PostCard'
import PostModal from './components/PostModal'
import CreatePostModal from './components/CreatePostModal'
import AuthModal from './components/AuthModal'

function AppInner() {
  const { currentUser, logout } = useAuth()

  const [posts, setPosts] = useLocalStorage<NeedPost[]>('haven.posts', SEED_POSTS)
  const [revealedContacts, setRevealedContacts] = useLocalStorage<string[]>(
    'haven.revealedContacts',
    []
  )

  const [congregation, setCongregation] = useState<Congregation | 'all'>('all')
  const [category, setCategory] = useState<NeedCategory | 'all'>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showAuth, setShowAuth] = useState(false)
  // Remembers what the user was trying to do so we can resume it right after sign-in.
  const [pendingAction, setPendingAction] = useState<null | (() => void)>(null)

  const filtered = useMemo(() => {
    return posts
      .filter((p) => congregation === 'all' || p.congregation === congregation)
      .filter((p) => category === 'all' || p.category === category)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [posts, congregation, category])

  const totalRaised = posts.reduce((sum, p) => sum + p.amountRaised, 0)
  const activeCount = posts.filter((p) => p.amountRaised < p.amountNeeded).length
  const openPost = posts.find((p) => p.id === openId) || null

  function requireAuth(action: () => void) {
    if (currentUser) {
      action()
    } else {
      setPendingAction(() => action)
      setShowAuth(true)
    }
  }

  function handleAuthSuccess() {
    setShowAuth(false)
    if (pendingAction) {
      pendingAction()
      setPendingAction(null)
    }
  }

  function handleDonate(id: string, amount: number) {
    requireAuth(() => {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, amountRaised: Math.min(p.amountNeeded, p.amountRaised + amount) }
            : p
        )
      )
    })
  }

  function handleRequestContact(id: string) {
    requireAuth(() => {
      setRevealedContacts((prev) => (prev.includes(id) ? prev : [...prev, id]))
      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, contactRequests: p.contactRequests + 1 } : p))
      )
    })
  }

  function handleCreate(draft: DraftNeedPost) {
    if (!currentUser) return
    const newPost: NeedPost = {
      id: `p${Date.now()}`,
      title: draft.title,
      story: draft.story,
      category: draft.category,
      congregation: draft.congregation,
      institutionName: draft.institutionName,
      amountNeeded: draft.amountNeeded,
      amountRaised: 0,
      contact: { phone: draft.phone, neighborhood: draft.neighborhood, city: draft.city },
      createdAt: new Date().toISOString(),
      contactRequests: 0,
      postedBy: currentUser.id,
    }
    setPosts((prev) => [newPost, ...prev])
    setShowCreate(false)
  }

  return (
    <div className="min-h-screen bg-ink">
      <Header
        onGiveStory={() => requireAuth(() => setShowCreate(true))}
        totalRaised={totalRaised}
        activeCount={activeCount}
        currentUser={currentUser}
        onSignIn={() => setShowAuth(true)}
        onSignOut={logout}
      />

      <FilterBar
        congregation={congregation}
        setCongregation={setCongregation}
        category={category}
        setCategory={setCategory}
      />

      <main className="max-w-5xl mx-auto px-6 pb-24">
        {filtered.length === 0 ? (
          <div className="text-center py-24">
            <p className="font-display text-parchment/50 text-xl">No requests match yet.</p>
            <p className="font-body text-parchment/30 text-sm mt-2">
              Try a different filter, or be the first to share a need here.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-5 mt-2">
            {filtered.map((post) => (
              <PostCard key={post.id} post={post} onOpen={setOpenId} />
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-brass/10 py-8">
        <p className="text-center text-xs text-parchment/25 font-mono">
          Haven &middot; a community-run demo &middot; all data lives only in this browser
        </p>
      </footer>

      {openPost && (
        <PostModal
          post={openPost}
          onClose={() => setOpenId(null)}
          onDonate={handleDonate}
          onRequestContact={handleRequestContact}
          contactRevealed={revealedContacts.includes(openPost.id)}
        />
      )}

      {showCreate && (
        <CreatePostModal onClose={() => setShowCreate(false)} onCreate={handleCreate} />
      )}

      {showAuth && (
        <AuthModal
          onClose={() => {
            setShowAuth(false)
            setPendingAction(null)
          }}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  )
}
