import { SignIn } from '@clerk/nextjs'

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-4">
      <SignIn
        appearance={{
          elements: {
            rootBox: 'mx-auto',
            card: 'shadow-md border border-border rounded-xl',
            headerTitle: 'text-ink font-semibold',
            headerSubtitle: 'text-foreground-muted',
            formButtonPrimary: 'bg-ink hover:bg-ink/90 text-paper',
            footerActionLink: 'text-gold hover:text-gold-dark',
          },
        }}
      />
    </div>
  )
}
