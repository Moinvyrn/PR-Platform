import { SignUp } from '@clerk/nextjs'

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-4">
      <SignUp
        appearance={{
          elements: {
            rootBox: 'mx-auto',
            card: 'shadow-md border border-border rounded-xl',
            headerTitle: 'text-ink font-semibold',
            headerSubtitle: 'text-foreground-muted',
            formButtonPrimary: 'bg-accent hover:bg-accent/90 text-ink',
            footerActionLink: 'text-green hover:text-green',
          },
        }}
      />
    </div>
  )
}
