import { UserRound } from 'lucide-react';

interface UserAvatarProps {
  name?: string;
  photo?: string;
  className?: string;
  fallbackClassName?: string;
}

const UserAvatar = ({
  name,
  photo,
  className = 'h-9 w-9 rounded-full',
  fallbackClassName = 'bg-brand-navy font-label text-label-md font-bold text-white',
}: UserAvatarProps) => {
  if (photo) {
    return (
      <img
        src={photo}
        alt={name ? `Foto de ${name}` : 'Foto de perfil'}
        className={`${className} object-cover`}
      />
    );
  }
  return (
    <span className={`${className} grid place-items-center ${fallbackClassName}`}>
      {(name || 'U').charAt(0).toUpperCase()}
    </span>
  );
};

export default UserAvatar;
