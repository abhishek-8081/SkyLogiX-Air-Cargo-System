import { Link, useLocation } from 'react-router-dom';
import { Package, Search } from 'lucide-react';
import clsx from 'clsx';

const Navbar = () => {
    const location = useLocation();

    const navItems = [
        { name: 'Track Cargo', path: '/track', icon: Search },
        { name: 'Release Cargo', path: '/book', icon: Package },
    ];

    return (
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">
                    <div className="flex items-center">
                        <Link to="/" className="flex-shrink-0 flex items-center gap-2">
                            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
                                SL
                            </div>
                            <span className="font-bold text-xl tracking-tight text-gray-900">Sky<span className="text-blue-600">LogiX</span></span>
                        </Link>
                    </div>
                    <div className="hidden sm:flex sm:space-x-8">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = location.pathname.startsWith(item.path);
                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className={clsx(
                                        'inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors duration-200',
                                        isActive
                                            ? 'border-blue-500 text-gray-900'
                                            : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                                    )}
                                >
                                    <Icon className="w-4 h-4 mr-2" />
                                    {item.name}
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
