import { Button } from "@/components/ui/button"
import { ShieldCheck, ArrowRight, Zap } from "lucide-react"
import { Link } from "wouter"

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-background px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8">
      <div className="absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute right-0 top-1/2 h-[400px] w-[400px] -translate-y-1/2 rounded-full bg-accent/10 blur-3xl" />
      </div>

      <div className="mx-auto max-w-6xl">
        <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
          {/* Text content */}
          <div className="text-center lg:text-left">
            {/* Badge */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-2 text-sm font-medium text-primary">
              <Zap className="h-4 w-4" />
              Fraud caught in milliseconds
            </div>

            {/* Main headline */}
            <h1 className="mb-6 text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Built to fight MoMo theft
            </h1>

            {/* Subheadline with specific 4-layer protection */}
            <p className="mb-8 text-pretty text-lg leading-relaxed text-muted-foreground">
              Every account gets 4-layer fraud protection: Device fingerprinting, identity verification, behavioral
              analysis, and real-time monitoring.
            </p>

            {/* Large CTA buttons */}
            <div className="flex flex-col gap-4 sm:flex-row sm:justify-center lg:justify-start">
              <Link href="/register">
                <Button
                  size="lg"
                  className="h-14 bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-8 text-base font-semibold text-white hover:from-[#6D28D9] hover:to-[#9333EA]"
                >
                  Create Account
                </Button>
              </Link>
              <Link href="/login">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-14 border-primary bg-transparent px-8 text-base font-semibold text-primary hover:bg-primary/5"
                >
                  Log In
                </Button>
              </Link>
            </div>

            <p className="mt-6 text-sm text-muted-foreground">Get started in 2 minutes</p>
          </div>

          {/* Phone mockup - visible on all screens */}
          <div className="relative mt-12 lg:mt-0">
            <div className="relative mx-auto w-[320px]">
              <div className="absolute -inset-4 rounded-3xl bg-gradient-to-b from-primary/20 to-accent/20 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2.5rem] border border-border/50 bg-card p-2 shadow-2xl">
                <div className="rounded-[2rem] bg-foreground/5 p-6">
                  <div className="mb-6 flex items-center justify-between">
                    <div className="h-6 w-6 rounded-full bg-primary/20" />
                    <div className="text-xs text-muted-foreground">9:41</div>
                    <div className="flex gap-1">
                      <div className="h-2 w-4 rounded-sm bg-muted-foreground/40" />
                      <div className="h-2 w-2 rounded-sm bg-muted-foreground/40" />
                    </div>
                  </div>

                  <div className="mb-4 text-center">
                    <p className="text-xs text-muted-foreground">Available Balance</p>
                    <p className="text-3xl font-bold text-foreground">GH₵ 2,450.00</p>
                  </div>

                  <div className="mb-6 flex justify-center gap-4">
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <ArrowRight className="h-5 w-5 -rotate-45" />
                      </div>
                      <span className="text-xs text-muted-foreground">Send</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                        <ArrowRight className="h-5 w-5 rotate-135" />
                      </div>
                      <span className="text-xs text-muted-foreground">Receive</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <span className="text-xs text-muted-foreground">Secure</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between rounded-xl bg-background p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-600">
                          <ArrowRight className="h-4 w-4 rotate-180" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Kwame A.</p>
                          <p className="text-xs text-muted-foreground">Received</p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-green-600">+GH₵ 150</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-background p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <ArrowRight className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">Ama K.</p>
                          <p className="text-xs text-muted-foreground">Sent</p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-foreground">-GH₵ 80</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
