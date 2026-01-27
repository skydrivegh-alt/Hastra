export function TrustIndicators() {
  return (
    <section className="border-y border-border/40 bg-muted/30 py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <p className="mb-6 text-center text-sm text-muted-foreground">
          Powered by SEON&apos;s 900+ real-time fraud signals + SmileID + Stripe + Paystack
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
          <span className="text-lg font-semibold text-muted-foreground/60 transition-colors hover:text-muted-foreground">
            SEON
          </span>
          <span className="text-muted-foreground/40">•</span>
          <span className="text-lg font-semibold text-muted-foreground/60 transition-colors hover:text-muted-foreground">
            SmileID
          </span>
          <span className="text-muted-foreground/40">•</span>
          <span className="text-lg font-semibold text-muted-foreground/60 transition-colors hover:text-muted-foreground">
            Paystack
          </span>
          <span className="text-muted-foreground/40">•</span>
          <span className="text-lg font-semibold text-muted-foreground/60 transition-colors hover:text-muted-foreground">
            Stripe
          </span>
        </div>
      </div>
    </section>
  )
}
