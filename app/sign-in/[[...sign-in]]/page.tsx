import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-background" />
      <div className="relative z-10">
        <SignIn
          appearance={{
            elements: {
              rootBox: "mx-auto",
              card: "bg-card/80 backdrop-blur-xl border border-border shadow-2xl",
            },
          }}
          fallbackRedirectUrl="/studio"
          signUpUrl="/sign-up"
        />
      </div>
    </div>
  );
}
