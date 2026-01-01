import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { ActiveBookingBanner } from "@/components/ActiveBookingBanner";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Droplets,
  Zap,
  Hammer,
  Paintbrush,
  Wind,
  Wrench,
  Snowflake,
  WashingMachine,
  Home,
  SprayCan,
  Sofa,
  Droplet,
  Bug,
  Sun,
  Camera,
  Truck,
  Package,
  Car,
  Flower2,
  GraduationCap,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

// Service categories organized by phase
interface SubService {
  id: string;
  name: string;
}

interface ServiceCategory {
  id: string;
  name: string;
  icon: LucideIcon;
  bgClass: string;
  iconClass: string;
  subServices: SubService[];
  dbServiceType: "plumber" | "electrician" | "carpenter" | "painter" | "hvac" | "handyman";
}

interface ServiceGroup {
  phase: number;
  title: string;
  subtitle: string;
  categories: ServiceCategory[];
}

const serviceGroups: ServiceGroup[] = [
  {
    phase: 1,
    title: "Home Repair & Maintenance",
    subtitle: "Most popular services",
    categories: [
      {
        id: "plumber",
        name: "Plumber",
        icon: Droplets,
        bgClass: "bg-blue-100",
        iconClass: "text-blue-600",
        dbServiceType: "plumber",
        subServices: [
          { id: "pipe_leakage", name: "Pipe Leakage" },
          { id: "tap_repair", name: "Tap Repair" },
          { id: "bathroom_fittings", name: "Bathroom Fittings" },
        ],
      },
      {
        id: "electrician",
        name: "Electrician",
        icon: Zap,
        bgClass: "bg-yellow-100",
        iconClass: "text-yellow-600",
        dbServiceType: "electrician",
        subServices: [
          { id: "wiring", name: "Wiring" },
          { id: "switch_socket_repair", name: "Switch/Socket Repair" },
          { id: "light_fan_installation", name: "Light & Fan Installation" },
        ],
      },
      {
        id: "hvac",
        name: "AC Repair & Service",
        icon: Snowflake,
        bgClass: "bg-cyan-100",
        iconClass: "text-cyan-600",
        dbServiceType: "hvac",
        subServices: [
          { id: "ac_servicing", name: "AC Servicing" },
          { id: "gas_refill", name: "Gas Refill" },
          { id: "ac_installation", name: "Installation / Removal" },
        ],
      },
      {
        id: "appliance_repair",
        name: "Appliance Repair",
        icon: WashingMachine,
        bgClass: "bg-purple-100",
        iconClass: "text-purple-600",
        dbServiceType: "electrician",
        subServices: [
          { id: "washing_machine", name: "Washing Machine" },
          { id: "refrigerator", name: "Refrigerator" },
          { id: "microwave", name: "Microwave" },
        ],
      },
      {
        id: "handyman",
        name: "Handyman",
        icon: Wrench,
        bgClass: "bg-gray-100",
        iconClass: "text-gray-600",
        dbServiceType: "handyman",
        subServices: [
          { id: "drilling", name: "Drilling" },
          { id: "minor_fixing", name: "Minor Fixing" },
          { id: "furniture_fitting", name: "Furniture Fitting" },
        ],
      },
    ],
  },
  {
    phase: 2,
    title: "Cleaning Services",
    subtitle: "Keep your home spotless",
    categories: [
      {
        id: "home_cleaning",
        name: "Home Cleaning",
        icon: Home,
        bgClass: "bg-emerald-100",
        iconClass: "text-emerald-600",
        dbServiceType: "handyman",
        subServices: [
          { id: "deep_cleaning", name: "Deep Cleaning" },
          { id: "kitchen_cleaning", name: "Kitchen Cleaning" },
          { id: "bathroom_cleaning", name: "Bathroom Cleaning" },
        ],
      },
      {
        id: "sofa_carpet",
        name: "Sofa & Carpet Cleaning",
        icon: Sofa,
        bgClass: "bg-amber-100",
        iconClass: "text-amber-600",
        dbServiceType: "handyman",
        subServices: [
          { id: "sofa_cleaning", name: "Sofa Cleaning" },
          { id: "carpet_shampooing", name: "Carpet Shampooing" },
        ],
      },
      {
        id: "water_tank",
        name: "Water Tank Cleaning",
        icon: Droplet,
        bgClass: "bg-sky-100",
        iconClass: "text-sky-600",
        dbServiceType: "plumber",
        subServices: [
          { id: "tank_cleaning", name: "Tank Cleaning" },
          { id: "tank_sanitization", name: "Tank Sanitization" },
        ],
      },
      {
        id: "ro_service",
        name: "RO / Water Purifier",
        icon: SprayCan,
        bgClass: "bg-teal-100",
        iconClass: "text-teal-600",
        dbServiceType: "plumber",
        subServices: [
          { id: "ro_servicing", name: "RO Servicing" },
          { id: "filter_replacement", name: "Filter Replacement" },
        ],
      },
      {
        id: "geyser_repair",
        name: "Geyser Repair",
        icon: Wind,
        bgClass: "bg-orange-100",
        iconClass: "text-orange-600",
        dbServiceType: "electrician",
        subServices: [
          { id: "geyser_servicing", name: "Geyser Servicing" },
          { id: "geyser_installation", name: "Geyser Installation" },
        ],
      },
    ],
  },
  {
    phase: 3,
    title: "Specialized & Premium",
    subtitle: "Professional services",
    categories: [
      {
        id: "pest_control",
        name: "Pest Control",
        icon: Bug,
        bgClass: "bg-red-100",
        iconClass: "text-red-600",
        dbServiceType: "handyman",
        subServices: [
          { id: "cockroach_control", name: "Cockroach Control" },
          { id: "termite_control", name: "Termite Control" },
          { id: "bed_bug_control", name: "Bed Bug Control" },
        ],
      },
      {
        id: "painter",
        name: "Painting & Polishing",
        icon: Paintbrush,
        bgClass: "bg-indigo-100",
        iconClass: "text-indigo-600",
        dbServiceType: "painter",
        subServices: [
          { id: "wall_painting", name: "Wall Painting" },
          { id: "wood_polishing", name: "Wood Polishing" },
          { id: "waterproofing", name: "Waterproofing" },
        ],
      },
      {
        id: "carpenter",
        name: "Interior Work",
        icon: Hammer,
        bgClass: "bg-amber-100",
        iconClass: "text-amber-700",
        dbServiceType: "carpenter",
        subServices: [
          { id: "modular_kitchen", name: "Modular Kitchen" },
          { id: "wardrobe", name: "Wardrobe" },
          { id: "false_ceiling", name: "False Ceiling" },
        ],
      },
      {
        id: "solar_installation",
        name: "Solar Panel Installation",
        icon: Sun,
        bgClass: "bg-yellow-100",
        iconClass: "text-yellow-600",
        dbServiceType: "electrician",
        subServices: [
          { id: "solar_installation", name: "Panel Installation" },
          { id: "solar_maintenance", name: "Maintenance" },
        ],
      },
      {
        id: "cctv_installation",
        name: "CCTV Installation",
        icon: Camera,
        bgClass: "bg-slate-100",
        iconClass: "text-slate-600",
        dbServiceType: "electrician",
        subServices: [
          { id: "cctv_setup", name: "CCTV Setup" },
          { id: "cctv_repair", name: "CCTV Repair" },
        ],
      },
    ],
  },
  {
    phase: 4,
    title: "On-Demand & Logistics",
    subtitle: "Moving & transport services",
    categories: [
      {
        id: "packers_movers",
        name: "Packers & Movers",
        icon: Truck,
        bgClass: "bg-blue-100",
        iconClass: "text-blue-600",
        dbServiceType: "handyman",
        subServices: [
          { id: "local_shifting", name: "Local Shifting" },
          { id: "intercity_shifting", name: "Intercity Shifting" },
        ],
      },
      {
        id: "furniture_assembly",
        name: "Furniture Assembly",
        icon: Package,
        bgClass: "bg-orange-100",
        iconClass: "text-orange-600",
        dbServiceType: "carpenter",
        subServices: [
          { id: "assembly", name: "Furniture Assembly" },
          { id: "disassembly", name: "Furniture Disassembly" },
        ],
      },
      {
        id: "vehicle_assistance",
        name: "Vehicle Breakdown",
        icon: Car,
        bgClass: "bg-red-100",
        iconClass: "text-red-600",
        dbServiceType: "handyman",
        subServices: [
          { id: "towing", name: "Towing Service" },
          { id: "battery_jumpstart", name: "Battery Jumpstart" },
          { id: "flat_tire", name: "Flat Tire" },
        ],
      },
    ],
  },
  {
    phase: 5,
    title: "Lifestyle Services",
    subtitle: "Personal & recurring services",
    categories: [
      {
        id: "gardener",
        name: "Gardener",
        icon: Flower2,
        bgClass: "bg-green-100",
        iconClass: "text-green-600",
        dbServiceType: "handyman",
        subServices: [
          { id: "garden_maintenance", name: "Garden Maintenance" },
          { id: "lawn_mowing", name: "Lawn Mowing" },
          { id: "plant_care", name: "Plant Care" },
        ],
      },
      {
        id: "car_wash",
        name: "Car Wash (Doorstep)",
        icon: Car,
        bgClass: "bg-blue-100",
        iconClass: "text-blue-500",
        dbServiceType: "handyman",
        subServices: [
          { id: "exterior_wash", name: "Exterior Wash" },
          { id: "interior_cleaning", name: "Interior Cleaning" },
          { id: "full_detailing", name: "Full Detailing" },
        ],
      },
      {
        id: "home_tutor",
        name: "Home Tutor",
        icon: GraduationCap,
        bgClass: "bg-violet-100",
        iconClass: "text-violet-600",
        dbServiceType: "handyman",
        subServices: [
          { id: "primary_tutor", name: "Primary Level" },
          { id: "secondary_tutor", name: "Secondary Level" },
          { id: "higher_secondary", name: "Higher Secondary" },
        ],
      },
      {
        id: "beauty_services",
        name: "Beauty Services",
        icon: Sparkles,
        bgClass: "bg-pink-100",
        iconClass: "text-pink-600",
        dbServiceType: "handyman",
        subServices: [
          { id: "haircut", name: "Haircut" },
          { id: "facial", name: "Facial" },
          { id: "makeup", name: "Makeup" },
          { id: "manicure_pedicure", name: "Manicure & Pedicure" },
        ],
      },
    ],
  },
];

export default function ServicesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(null);
  const [selectedSubService, setSelectedSubService] = useState<SubService | null>(null);
  const [bookingDescription, setBookingDescription] = useState("");
  const [bookingPrice, setBookingPrice] = useState("");
  const [bookingAddress, setBookingAddress] = useState("");
  const [isBooking, setIsBooking] = useState(false);
  const [showBookingDialog, setShowBookingDialog] = useState(false);
  
  const { toast } = useToast();
  const { user } = useAuth();

  const handleCategoryClick = (category: ServiceCategory) => {
    setSelectedCategory(category);
  };

  const handleSubServiceClick = (subService: SubService) => {
    setSelectedSubService(subService);
    setBookingDescription(subService.name);
    // Show booking dialog after selecting sub-service
    setShowBookingDialog(true);
  };

  const confirmBooking = async () => {
    if (!user || !selectedCategory || !bookingDescription.trim()) {
      toast({
        title: "Description Required",
        description: "Please describe the service you need.",
        variant: "destructive",
      });
      return;
    }

    if (!bookingPrice || parseFloat(bookingPrice) <= 0) {
      toast({
        title: "Price Required",
        description: "Please enter your offered price.",
        variant: "destructive",
      });
      return;
    }

    setIsBooking(true);
    try {
      // Create booking without provider_id - it will be visible to all matching providers
      const { error } = await supabase.from("bookings").insert({
        client_id: user.id,
        provider_id: null, // No specific provider - broadcast to all
        service_type: selectedCategory.dbServiceType,
        description: `${selectedSubService?.name || selectedCategory.name}: ${bookingDescription}`,
        price: parseFloat(bookingPrice),
        address: bookingAddress || null,
        status: "pending" as const,
      });

      if (error) throw error;

      toast({
        title: "Request Posted!",
        description: "Your request is now visible to all available providers.",
      });
      
      // Reset form
      setSelectedCategory(null);
      setSelectedSubService(null);
      setBookingDescription("");
      setBookingPrice("");
      setBookingAddress("");
      setShowBookingDialog(false);
    } catch (error) {
      console.error("Booking error:", error);
      toast({
        title: "Booking Failed",
        description: "Could not post your request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsBooking(false);
    }
  };

  const closeBookingDialog = () => {
    setShowBookingDialog(false);
  };

  const closeCategoryDialog = () => {
    setSelectedCategory(null);
    setSelectedSubService(null);
  };

  // Filter categories based on search
  const filteredGroups = serviceGroups.map(group => ({
    ...group,
    categories: group.categories.filter(cat =>
      cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.subServices.some(sub => sub.name.toLowerCase().includes(searchQuery.toLowerCase()))
    ),
  })).filter(group => group.categories.length > 0);

  return (
    <div className="min-h-screen bg-background content-padding-bottom">

      <main className="px-4 py-6 space-y-6">
        {/* Active Booking Banner */}
        <ActiveBookingBanner />

        {/* Search Bar */}
        <div className="relative animate-fade-in">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search for services..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-card border-border"
          />
        </div>

        {/* Service Groups */}
        {filteredGroups.map((group, groupIndex) => (
          <section key={group.phase} className="animate-slide-up" style={{ animationDelay: `${groupIndex * 100}ms` }}>
            <h3 className="text-lg font-semibold text-foreground mb-1">{group.title}</h3>
            <p className="text-sm text-muted-foreground mb-4">{group.subtitle}</p>
            
            <div className="grid grid-cols-3 gap-3">
              {group.categories.map((category) => {
                const Icon = category.icon;
                return (
                  <button
                    key={category.id}
                    onClick={() => handleCategoryClick(category)}
                    className="bg-card rounded-xl p-4 flex flex-col items-center gap-2 shadow-card border border-border hover:shadow-md hover:border-primary/30 transition-all text-center"
                  >
                    <div className={`w-14 h-14 rounded-xl ${category.bgClass} flex items-center justify-center`}>
                      <Icon className={`w-7 h-7 ${category.iconClass}`} />
                    </div>
                    <div>
                      <p className="font-medium text-foreground text-xs leading-tight">{category.name}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{category.subServices.length} services</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </main>

      {/* Category Detail Dialog - Select Sub-service */}
      <Dialog open={!!selectedCategory && !showBookingDialog} onOpenChange={closeCategoryDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedCategory && (
                <>
                  <div className={`w-10 h-10 rounded-lg ${selectedCategory.bgClass} flex items-center justify-center`}>
                    <selectedCategory.icon className={`w-5 h-5 ${selectedCategory.iconClass}`} />
                  </div>
                  {selectedCategory.name}
                </>
              )}
            </DialogTitle>
            <DialogDescription>Select a service type to request</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-2 py-4">
            {selectedCategory?.subServices.map((subService) => (
              <button
                key={subService.id}
                onClick={() => handleSubServiceClick(subService)}
                className="w-full p-4 rounded-lg border border-border hover:border-primary hover:bg-primary/5 text-left transition-all"
              >
                <span className="font-medium">{subService.name}</span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Booking Dialog - Enter Price & Details */}
      <Dialog open={showBookingDialog} onOpenChange={closeBookingDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Post Service Request</DialogTitle>
            <DialogDescription>
              Set your price and details. All available providers will see your request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedSubService && (
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="text-sm text-muted-foreground">Selected Service</p>
                <p className="font-medium">{selectedCategory?.name} - {selectedSubService.name}</p>
              </div>
            )}

            {/* Price Input */}
            <div className="space-y-2">
              <Label htmlFor="price" className="flex items-center gap-1">
                Your Offered Price <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">PKR</span>
                <Input
                  id="price"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Enter your price"
                  value={bookingPrice}
                  onChange={(e) => setBookingPrice(e.target.value)}
                  className="pl-12"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Set a fair price for the service you need
              </p>
            </div>

            {/* Address Input */}
            <div className="space-y-2">
              <Label htmlFor="address">Your Address</Label>
              <Input
                id="address"
                placeholder="Enter your location/address"
                value={bookingAddress}
                onChange={(e) => setBookingAddress(e.target.value)}
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Service Details <span className="text-destructive">*</span></Label>
              <Textarea
                id="description"
                placeholder="Describe your specific requirements..."
                value={bookingDescription}
                onChange={(e) => setBookingDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={closeBookingDialog} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button 
              onClick={confirmBooking} 
              disabled={isBooking || !bookingPrice || !bookingDescription.trim()}
              className="w-full sm:w-auto"
            >
              {isBooking ? "Posting..." : "Post Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
