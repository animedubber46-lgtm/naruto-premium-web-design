import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Crown, MessageCircle, Check, Zap, Shield, Tv, Star } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import ParticleBackground from "@/components/ParticleBackground";

export default function PremiumPage() {
  const [selectedPlan, setSelectedPlan] = useState<"15days" | "1month">("1month");

  const handleTelegram = () => {
    window.open("https://t.me/Premium_le", "_blank");
  };

  const features = [
    { icon: Tv, text: "Unlimited anime streaming" },
    { icon: Shield, text: "HD quality, ad-free" },
    { icon: Star, text: "Save favorites & continue watching" },
    { icon: Zap, text: "Early access to new episodes" },
  ];

  return (
    <div className="min-h-screen bg-background pt-20 pb-16 relative overflow-hidden">
      <ParticleBackground />

      {/* Background glow */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/30 mb-6">
            <Crown size={16} className="text-primary" />
            <span className="text-primary text-sm font-semibold neon-text">PREMIUM ACCESS</span>
          </div>
          <h1 className="text-4xl font-black mb-3">
            Unlock <span className="text-primary neon-text">Premium</span>
          </h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Get unlimited access to all anime episodes, HD streaming, and exclusive features.
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
          {features.map(({ icon: Icon, text }) => (
            <div key={text} className="glass-panel rounded-xl p-4 border border-primary/10 text-center">
              <Icon size={20} className="text-primary mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>

        {/* Plans */}
        <div className="grid md:grid-cols-2 gap-4 mb-8">
          {/* 15 Days */}
          <div
            className={`glass-panel rounded-2xl p-6 border-2 cursor-pointer transition-all duration-300 ${selectedPlan === "15days" ? "border-primary neon-border" : "border-border/50 hover:border-primary/50"}`}
            onClick={() => setSelectedPlan("15days")}
            data-testid="card-plan-15days"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-muted-foreground">Starter</p>
                <h3 className="text-2xl font-black text-foreground">15 Days</h3>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${selectedPlan === "15days" ? "border-primary bg-primary" : "border-muted"}`}>
                {selectedPlan === "15days" && <Check size={12} className="text-white" />}
              </div>
            </div>
            <div className="mb-4">
              <span className="text-4xl font-black text-primary">₹10</span>
              <span className="text-muted-foreground text-sm ml-1">/ 15 days</span>
            </div>
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><Check size={12} className="text-green-400" /> Full anime access</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-green-400" /> HD streaming</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-green-400" /> 1 device login</li>
            </ul>
          </div>

          {/* 1 Month */}
          <div
            className={`glass-panel rounded-2xl p-6 border-2 cursor-pointer transition-all duration-300 relative ${selectedPlan === "1month" ? "border-primary neon-border" : "border-border/50 hover:border-primary/50"}`}
            onClick={() => setSelectedPlan("1month")}
            data-testid="card-plan-1month"
          >
            <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-3">
              BEST VALUE
            </Badge>
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-muted-foreground">Premium</p>
                <h3 className="text-2xl font-black text-foreground">1 Month</h3>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${selectedPlan === "1month" ? "border-primary bg-primary" : "border-muted"}`}>
                {selectedPlan === "1month" && <Check size={12} className="text-white" />}
              </div>
            </div>
            <div className="mb-4">
              <span className="text-4xl font-black text-primary">₹19</span>
              <span className="text-muted-foreground text-sm ml-1">/ month</span>
            </div>
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><Check size={12} className="text-green-400" /> Everything in Starter</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-green-400" /> Priority support</li>
              <li className="flex items-center gap-2"><Check size={12} className="text-green-400" /> Early access content</li>
            </ul>
          </div>
        </div>

        {/* Payment Section */}
        <div className="glass-panel rounded-2xl p-8 border border-primary/20 neon-border">
          <h2 className="text-lg font-bold text-center mb-2">Complete Payment</h2>
          <p className="text-muted-foreground text-sm text-center mb-6">
            Scan the QR code below and contact us on Telegram
          </p>

          <div className="flex flex-col md:flex-row gap-6 items-center">
            {/* QR Code */}
            <div className="flex-shrink-0">
              <div className="w-52 h-52 rounded-xl overflow-hidden border-2 border-primary/30 bg-white p-2">
                <img
                  src="/payment-qr.jpg"
                  alt="Airtel Pay QR Code"
                  className="w-full h-full object-contain"
                />
              </div>
              <p className="text-xs text-muted-foreground text-center mt-2">Scan to pay via PhonePe / UPI</p>
            </div>

            {/* Instructions & Telegram */}
            <div className="flex-1 space-y-4 w-full">
              <div className="text-sm text-muted-foreground space-y-1.5">
                <p className="font-semibold text-foreground text-xs uppercase tracking-wide mb-2">How to get access:</p>
                <p>1. Scan QR and pay <strong className="text-primary">{selectedPlan === "15days" ? "₹10" : "₹19"}</strong></p>
                <p>2. Screenshot your payment receipt</p>
                <p>3. Contact us on Telegram with screenshot</p>
                <p>4. Receive your login credentials within minutes</p>
              </div>

              {/* Telegram button */}
              <Button
                onClick={handleTelegram}
                className="w-full bg-[#2AABEE] hover:bg-[#229ED9] text-white font-semibold gap-2 shadow-[0_0_20px_rgba(42,171,238,0.3)] hover:shadow-[0_0_30px_rgba(42,171,238,0.5)] transition-all"
                data-testid="button-telegram-contact"
              >
                <MessageCircle size={18} />
                Contact on Telegram for Premium
              </Button>
            </div>
          </div>
        </div>

        <div className="text-center mt-6">
          <Link href="/login" className="text-sm text-muted-foreground hover:text-primary transition-colors">
            Already have credentials? Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
