import {
  BookOpen,
  Camera,
  Dumbbell,
  Gamepad2,
  Mountain,
  Music,
  Plane,
  Utensils,
} from 'lucide-react';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';

const categories = [
  { name: 'Sports & Fitness', icon: Dumbbell, color: 'bg-emerald-600', count: '120+' },
  { name: 'Photography & Art', icon: Camera, color: 'bg-pink-600', count: '85+' },
  { name: 'Music & Jam Sessions', icon: Music, color: 'bg-purple-600', count: '60+' },
  { name: 'Gaming & Esports', icon: Gamepad2, color: 'bg-blue-600', count: '200+' },
  { name: 'Learning & Workshops', icon: BookOpen, color: 'bg-amber-600', count: '150+' },
  { name: 'Food & Social', icon: Utensils, color: 'bg-orange-600', count: '90+' },
  { name: 'Travel & Adventure', icon: Plane, color: 'bg-teal-600', count: '75+' },
  { name: 'Hiking & Outdoors', icon: Mountain, color: 'bg-green-600', count: '110+' },
];

interface InterestCategoriesProps {
  /**
   * Tighter spacing for pages that already sit inside a padded container,
   * such as the dashboard.
   */
  compact?: boolean;
}

export const InterestCategories = ({ compact = false }: InterestCategoriesProps) => (
  <section className={compact ? 'py-10' : 'bg-[var(--card)] px-4 py-24'}>
    <div className={compact ? '' : 'mx-auto max-w-7xl'}>
      <div className={compact ? 'mb-8 text-center' : 'mb-16 text-center'}>
        <Badge variant="info" className="mb-4">Explore</Badge>
        <h2 className="mb-4 text-4xl font-bold text-[var(--text)]">50+ Interest Categories</h2>
        <p className="mx-auto max-w-2xl text-xl text-[var(--text-secondary)]">
          Whatever you're into, there's a community for it. And if there isn't—create one.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-8">
        {categories.map((category) => (
          <Card key={category.name} padding="md" hover className="group text-center">
            <div
              className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-xl ${category.color}`}
            >
              <category.icon className="text-white" size={24} />
            </div>
            <h3 className="mb-1 font-semibold text-[var(--text)]">{category.name}</h3>
            <p className="text-sm text-[var(--text-secondary)]">{category.count} activities</p>
          </Card>
        ))}
      </div>
    </div>
  </section>
);
