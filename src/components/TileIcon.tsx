import React from 'react';
import {
  Anchor,
  Briefcase,
  Camera,
  Car,
  Clapperboard,
  Coffee,
  Coins,
  Crown,
  Droplet,
  Factory,
  Flag,
  FlaskConical,
  Fuel,
  Gem,
  HelpCircle,
  Landmark,
  Lock,
  Megaphone,
  Mic,
  Newspaper,
  Palmtree,
  Percent,
  Pickaxe,
  Plane,
  Printer,
  Server,
  ShieldAlert,
  Store,
  TrainFront,
  Trees,
  Truck,
  Tv,
  Zap,
} from 'lucide-react';

interface TileIconProps {
  icon: string;
  className?: string;
}

export const TileIcon: React.FC<TileIconProps> = ({ icon, className = 'w-3.5 h-3.5' }) => {
  switch (icon) {
    case 'flag':
      return <Flag className={className} />;
    case 'newspaper':
      return <Newspaper className={className} />;
    case 'store':
      return <Store className={className} />;
    case 'mic':
      return <Mic className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'clapperboard':
      return <Clapperboard className={className} />;
    case 'printer':
      return <Printer className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    case 'pickaxe':
      return <Pickaxe className={className} />;
    case 'trees':
      return <Trees className={className} />;
    case 'factory':
      return <Factory className={className} />;
    case 'fuel':
      return <Fuel className={className} />;
    case 'ship':
      return <Anchor className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'coins':
      return <Coins className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'palmtree':
      return <Palmtree className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'server':
      return <Server className={className} />;
    case 'flask':
      return <FlaskConical className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'train':
      return <TrainFront className={className} />;
    case 'truck':
      return <Truck className={className} />;
    case 'plane':
      return <Plane className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'droplet':
      return <Droplet className={className} />;
    case 'help':
      return <HelpCircle className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'percent':
      return <Percent className={className} />;
    case 'lock':
      return <Lock className={className} />;
    case 'shield-alert':
      return <ShieldAlert className={className} />;
    default:
      return <Briefcase className={className} />;
  }
};
