import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import hiremeLogo from "@/assets/hireme-logo.png";
import { Droplets, Zap, Hammer, Paintbrush, Snowflake, Wrench, User, Mail, Lock, ArrowLeft, WashingMachine, Home, Sofa, Droplet, SprayCan, Wind, Bug, Sun, Camera, Truck, Package, Car, Flower2, GraduationCap, Sparkles, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
type AuthView = "landing" | "login" | "client-signup" | "provider-service-select" | "provider-signup";
type UserRole = "client" | "provider";
type ServiceType = "plumber" | "electrician" | "carpenter" | "painter" | "hvac" | "handyman";
interface ServiceOption {
  id: string;
  type: ServiceType;
  label: string;
  icon: LucideIcon;
  bgClass: string;
  iconClass: string;
}
interface ServiceGroup {
  title: string;
  subtitle: string;
  services: ServiceOption[];
}
const serviceGroups: ServiceGroup[] = [{
  title: "Home Repair & Maintenance",
  subtitle: "Most popular services",
  services: [{
    id: "plumber",
    type: "plumber",
    label: "Plumber",
    icon: Droplets,
    bgClass: "bg-blue-100",
    iconClass: "text-blue-600"
  }, {
    id: "electrician",
    type: "electrician",
    label: "Electrician",
    icon: Zap,
    bgClass: "bg-yellow-100",
    iconClass: "text-yellow-600"
  }, {
    id: "hvac",
    type: "hvac",
    label: "AC Repair & Service",
    icon: Snowflake,
    bgClass: "bg-cyan-100",
    iconClass: "text-cyan-600"
  }, {
    id: "appliance_repair",
    type: "electrician",
    label: "Appliance Repair",
    icon: WashingMachine,
    bgClass: "bg-purple-100",
    iconClass: "text-purple-600"
  }, {
    id: "handyman",
    type: "handyman",
    label: "Handyman",
    icon: Wrench,
    bgClass: "bg-gray-100",
    iconClass: "text-gray-600"
  }]
}, {
  title: "Cleaning Services",
  subtitle: "Keep your home spotless",
  services: [{
    id: "home_cleaning",
    type: "handyman",
    label: "Home Cleaning",
    icon: Home,
    bgClass: "bg-emerald-100",
    iconClass: "text-emerald-600"
  }, {
    id: "sofa_carpet",
    type: "handyman",
    label: "Sofa & Carpet",
    icon: Sofa,
    bgClass: "bg-amber-100",
    iconClass: "text-amber-600"
  }, {
    id: "water_tank",
    type: "plumber",
    label: "Water Tank",
    icon: Droplet,
    bgClass: "bg-sky-100",
    iconClass: "text-sky-600"
  }, {
    id: "ro_service",
    type: "plumber",
    label: "RO / Water Purifier",
    icon: SprayCan,
    bgClass: "bg-teal-100",
    iconClass: "text-teal-600"
  }, {
    id: "geyser_repair",
    type: "electrician",
    label: "Geyser Repair",
    icon: Wind,
    bgClass: "bg-orange-100",
    iconClass: "text-orange-600"
  }]
}, {
  title: "Specialized & Premium",
  subtitle: "Professional services",
  services: [{
    id: "pest_control",
    type: "handyman",
    label: "Pest Control",
    icon: Bug,
    bgClass: "bg-red-100",
    iconClass: "text-red-600"
  }, {
    id: "painter",
    type: "painter",
    label: "Painting & Polishing",
    icon: Paintbrush,
    bgClass: "bg-indigo-100",
    iconClass: "text-indigo-600"
  }, {
    id: "carpenter",
    type: "carpenter",
    label: "Interior Work",
    icon: Hammer,
    bgClass: "bg-amber-100",
    iconClass: "text-amber-700"
  }, {
    id: "solar_installation",
    type: "electrician",
    label: "Solar Panel",
    icon: Sun,
    bgClass: "bg-yellow-100",
    iconClass: "text-yellow-600"
  }, {
    id: "cctv_installation",
    type: "electrician",
    label: "CCTV Installation",
    icon: Camera,
    bgClass: "bg-slate-100",
    iconClass: "text-slate-600"
  }]
}, {
  title: "On-Demand & Logistics",
  subtitle: "Moving & transport services",
  services: [{
    id: "packers_movers",
    type: "handyman",
    label: "Packers & Movers",
    icon: Truck,
    bgClass: "bg-blue-100",
    iconClass: "text-blue-600"
  }, {
    id: "furniture_assembly",
    type: "carpenter",
    label: "Furniture Assembly",
    icon: Package,
    bgClass: "bg-orange-100",
    iconClass: "text-orange-600"
  }, {
    id: "vehicle_assistance",
    type: "handyman",
    label: "Vehicle Breakdown",
    icon: Car,
    bgClass: "bg-red-100",
    iconClass: "text-red-600"
  }]
}, {
  title: "Lifestyle Services",
  subtitle: "Personal & recurring services",
  services: [{
    id: "gardener",
    type: "handyman",
    label: "Gardener",
    icon: Flower2,
    bgClass: "bg-green-100",
    iconClass: "text-green-600"
  }, {
    id: "car_wash",
    type: "handyman",
    label: "Car Wash",
    icon: Car,
    bgClass: "bg-blue-100",
    iconClass: "text-blue-500"
  }, {
    id: "home_tutor",
    type: "handyman",
    label: "Home Tutor",
    icon: GraduationCap,
    bgClass: "bg-violet-100",
    iconClass: "text-violet-600"
  }, {
    id: "beauty_services",
    type: "handyman",
    label: "Beauty Services",
    icon: Sparkles,
    bgClass: "bg-pink-100",
    iconClass: "text-pink-600"
  }]
}];
export default function AuthPage() {
  const [view, setView] = useState<AuthView>("landing");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [serviceType, setServiceType] = useState<ServiceType | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const {
    signIn,
    signUp,
    user,
    profile,
    loading: authLoading
  } = useAuth();
  const {
    toast
  } = useToast();
  const navigate = useNavigate();

  // Redirect authenticated users away from auth page
  useEffect(() => {
    if (!authLoading && user) {
      // If provider and not verified, redirect to onboarding
      if (profile?.role === "provider") {
        navigate("/provider-onboarding", {
          replace: true
        });
      } else {
        navigate("/", {
          replace: true
        });
      }
    }
  }, [user, profile, authLoading, navigate]);
  const allServices = serviceGroups.flatMap(g => g.services);
  const selectedService = allServices.find(s => s.id === selectedServiceId);
  const handleServiceSelect = (service: ServiceOption) => {
    setSelectedServiceId(service.id);
    setServiceType(service.type);
    setView("provider-signup");
  };
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const {
        error
      } = await signIn(email, password);
      if (error) {
        toast({
          title: "Login Failed",
          description: error.message || "Invalid email or password",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Welcome back!",
          description: "You have successfully logged in."
        });
        navigate("/");
      }
    } catch (error) {
      console.error("Auth error:", error);
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };
  const handleSignup = async (e: React.FormEvent, role: UserRole) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (!fullName.trim()) {
        toast({
          title: "Name Required",
          description: "Please enter your full name",
          variant: "destructive"
        });
        setIsLoading(false);
        return;
      }
      const {
        error
      } = await signUp(email, password, fullName, role, serviceType || "handyman");
      if (error) {
        if (error.message.includes("already registered")) {
          toast({
            title: "Account Exists",
            description: "This email is already registered. Please login instead.",
            variant: "destructive"
          });
        } else {
          toast({
            title: "Sign Up Failed",
            description: error.message,
            variant: "destructive"
          });
        }
      } else {
        if (role === "provider") {
          toast({
            title: "Account Created!",
            description: "Please complete your profile to start offering services."
          });
          navigate("/provider-onboarding");
        } else {
          toast({
            title: "Account Created!",
            description: "Welcome to HireME. You're now logged in."
          });
          navigate("/");
        }
      }
    } catch (error) {
      console.error("Auth error:", error);
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Show loading while checking auth status
  if (authLoading) {
    return <div className="min-h-screen bg-[#1a1a1a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-[#c8e636] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#666]">Loading...</p>
        </div>
      </div>;
  }

  // Landing Page
  if (view === "landing") {
    return <div className="min-h-screen bg-[#1a1a1a] flex flex-col">
        {/* Logo and Title Section */}
        <div className="flex-1 flex flex-col items-center justify-center px-6">
          {/* Logo */}
          <img alt="HireME Logo" className="w-32 h-32 rounded-2xl mb-6 shadow-lg" src="/lovable-uploads/2b7de1c8-3396-4dc6-b673-5f9af08e59b9.png" />

          {/* Title */}
          <h1 className="text-5xl font-bold text-white mb-4">HireME</h1>
          
          {/* Tagline */}
          <p className="text-xl text-white font-medium text-center">
            Book Skilled<br />Help Fast
          </p>
        </div>

        {/* Buttons Section */}
        <div className="px-6 pb-8 space-y-3">
          {/* Login Button */}
          <button onClick={() => setView("login")} className="w-full h-14 text-lg font-semibold bg-[#c8e636] hover:bg-[#b8d626] text-[#1a1a1a] rounded-xl transition-colors">
            Login
          </button>

          {/* Provider Button */}
          <button onClick={() => setView("provider-service-select")} className="w-full h-14 text-lg font-semibold bg-[#3a3a3a] hover:bg-[#4a4a4a] text-white rounded-xl transition-colors">
            Provider
          </button>

          {/* Client Button */}
          <button onClick={() => setView("client-signup")} className="w-full h-14 text-lg font-semibold bg-[#3a3a3a] hover:bg-[#4a4a4a] text-white rounded-xl transition-colors">
            I am a Service Taker
          </button>

          {/* Footer */}
          <p className="text-center text-[#666] text-sm pt-4">MADE BY XIAWO</p>
        </div>
      </div>;
  }

  // Login Page
  if (view === "login") {
    return <div className="min-h-screen bg-[#1a1a1a] flex flex-col">
        {/* Header */}
        <header className="flex items-center px-4 py-4">
          <button onClick={() => setView("landing")} className="p-2 text-white">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="font-bold text-xl text-white flex-1 text-center mr-8">Login</h1>
        </header>

        <main className="flex-1 px-6 py-8">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <img src={hiremeLogo} alt="HireME Logo" className="w-20 h-20 rounded-xl" />
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-white">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#666]" />
                <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className="pl-11 h-12 bg-[#2a2a2a] border-[#3a3a3a] text-white placeholder:text-[#666] rounded-xl" required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-white">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#666]" />
                <Input id="password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="pl-11 h-12 bg-[#2a2a2a] border-[#3a3a3a] text-white placeholder:text-[#666] rounded-xl" required />
              </div>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full h-14 text-lg font-semibold bg-[#c8e636] hover:bg-[#b8d626] text-[#1a1a1a] rounded-xl mt-8">
              {isLoading ? "Signing in..." : "Login"}
            </Button>
          </form>

          <p className="text-center text-[#666] mt-8">
            Don't have an account?{" "}
            <button onClick={() => setView("landing")} className="text-[#c8e636] font-medium">
              Sign Up
            </button>
          </p>
        </main>
      </div>;
  }

  // Client Signup Page
  if (view === "client-signup") {
    return <div className="min-h-screen bg-[#1a1a1a] flex flex-col">
        <header className="flex items-center px-4 py-4">
          <button onClick={() => setView("landing")} className="p-2 text-white">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="font-bold text-xl text-white flex-1 text-center mr-8">Create Account</h1>
        </header>

        <main className="flex-1 px-6 py-8">
          <div className="flex justify-center mb-8">
            <img src={hiremeLogo} alt="HireME Logo" className="w-20 h-20 rounded-xl" />
          </div>

          <p className="text-center text-white mb-8">Sign up to book services</p>

          <form onSubmit={e => handleSignup(e, "client")} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-white">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#666]" />
                <Input id="fullName" type="text" placeholder="John Doe" value={fullName} onChange={e => setFullName(e.target.value)} className="pl-11 h-12 bg-[#2a2a2a] border-[#3a3a3a] text-white placeholder:text-[#666] rounded-xl" required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-white">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#666]" />
                <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className="pl-11 h-12 bg-[#2a2a2a] border-[#3a3a3a] text-white placeholder:text-[#666] rounded-xl" required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-white">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#666]" />
                <Input id="password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="pl-11 h-12 bg-[#2a2a2a] border-[#3a3a3a] text-white placeholder:text-[#666] rounded-xl" required />
              </div>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full h-14 text-lg font-semibold bg-[#c8e636] hover:bg-[#b8d626] text-[#1a1a1a] rounded-xl mt-8">
              {isLoading ? "Creating Account..." : "Sign Up"}
            </Button>
          </form>

          <p className="text-center text-[#666] mt-8">
            Already have an account?{" "}
            <button onClick={() => setView("login")} className="text-[#c8e636] font-medium">
              Login
            </button>
          </p>
        </main>
      </div>;
  }

  // Provider Service Selection
  if (view === "provider-service-select") {
    return <div className="min-h-screen bg-[#1a1a1a] flex flex-col">
        <header className="flex items-center px-4 py-4">
          <button onClick={() => setView("landing")} className="p-2 text-white">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="font-bold text-xl text-white flex-1 text-center mr-8">Select Your Service</h1>
        </header>

        <main className="flex-1 px-4 py-6 overflow-y-auto">
          <p className="text-center text-[#888] mb-6">Choose the service you want to offer</p>

          <div className="space-y-6">
            {serviceGroups.map(group => <div key={group.title}>
                <h3 className="font-semibold text-white mb-1">{group.title}</h3>
                <p className="text-xs text-[#666] mb-3">{group.subtitle}</p>
                <div className="grid grid-cols-3 gap-3">
                  {group.services.map(service => {
                const Icon = service.icon;
                return <button key={service.id} onClick={() => handleServiceSelect(service)} className="flex flex-col items-center gap-2 p-3 rounded-xl bg-[#2a2a2a] hover:bg-[#3a3a3a] transition-colors">
                        <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", service.bgClass)}>
                          <Icon className={cn("w-5 h-5", service.iconClass)} />
                        </div>
                        <span className="text-xs font-medium text-white text-center leading-tight">{service.label}</span>
                      </button>;
              })}
                </div>
              </div>)}
          </div>
        </main>
      </div>;
  }

  // Provider Signup Page
  if (view === "provider-signup") {
    return <div className="min-h-screen bg-[#1a1a1a] flex flex-col">
        <header className="flex items-center px-4 py-4">
          <button onClick={() => setView("provider-service-select")} className="p-2 text-white">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="font-bold text-xl text-white flex-1 text-center mr-8">Provider Sign Up</h1>
        </header>

        <main className="flex-1 px-6 py-8">
          {selectedService && <div className="flex justify-center mb-6">
              <div className={cn("w-20 h-20 rounded-xl flex items-center justify-center", selectedService.bgClass)}>
                <selectedService.icon className={cn("w-10 h-10", selectedService.iconClass)} />
              </div>
            </div>}

          <p className="text-center text-white mb-8">
            Signing up as <span className="text-[#c8e636] font-medium">{selectedService?.label}</span>
          </p>

          <form onSubmit={e => handleSignup(e, "provider")} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-white">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#666]" />
                <Input id="fullName" type="text" placeholder="John Doe" value={fullName} onChange={e => setFullName(e.target.value)} className="pl-11 h-12 bg-[#2a2a2a] border-[#3a3a3a] text-white placeholder:text-[#666] rounded-xl" required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-white">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#666]" />
                <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className="pl-11 h-12 bg-[#2a2a2a] border-[#3a3a3a] text-white placeholder:text-[#666] rounded-xl" required />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-white">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#666]" />
                <Input id="password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="pl-11 h-12 bg-[#2a2a2a] border-[#3a3a3a] text-white placeholder:text-[#666] rounded-xl" required />
              </div>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full h-14 text-lg font-semibold bg-[#c8e636] hover:bg-[#b8d626] text-[#1a1a1a] rounded-xl mt-8">
              {isLoading ? "Creating Account..." : "Sign Up as Provider"}
            </Button>
          </form>

          <p className="text-center text-[#666] mt-8">
            Already have an account?{" "}
            <button onClick={() => setView("login")} className="text-[#c8e636] font-medium">
              Login
            </button>
          </p>
        </main>
      </div>;
  }
  return null;
}