import { Fingerprint, UserCheck, Bot, Zap } from "lucide-react"

const features = [
  {
    icon: Fingerprint,
    title: "Device Fingerprinting",
    description: "900+ signals analyzed — fake phones can't hide",
  },
  {
    icon: UserCheck,
    title: "Identity Verification",
    description: "SmileID confirms you're real — no fake accounts",
  },
  {
    icon: Bot,
    title: "Bot Detection",
    description: "AI watches behavior — robots blocked instantly",
  },
  {
    icon: Zap,
    title: "Real-Time Analysis",
    description: "Every transfer scanned in milliseconds",
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group rounded-2xl border border-border/50 bg-card p-6 shadow-sm transition-all hover:border-primary/30 hover:shadow-md"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-foreground">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
