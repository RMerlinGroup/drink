import React, { useContext } from 'react';
import { AuthContext } from '@/App';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Martini, Droplet, ChefHat, LogOut } from 'lucide-react';

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-orange-100">
      {/* Header */}
      <header className="bg-white border-b border-orange-200">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
              <Martini className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold gradient-text">Drink Maker Delivery</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              {user?.picture && (
                <img src={user.picture} alt={user.name} className="w-10 h-10 rounded-full" />
              )}
              <div>
                <p className="font-medium text-gray-900" data-testid="user-name">{user?.name}</p>
                <p className="text-sm text-gray-500">{user?.email}</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={handleLogout}
              data-testid="logout-button"
              className="btn-secondary"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="container mx-auto px-6 py-12">
        <div className="max-w-5xl mx-auto">
          <div className="mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4" data-testid="dashboard-title">
              Bem-vindo, {user?.name?.split(' ')[0]}!
            </h2>
            <p className="text-lg text-gray-600">
              Gerencie seus ingredientes e drinks de forma profissional
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <Card 
              className="card-hover cursor-pointer border-2 border-transparent hover:border-orange-200"
              onClick={() => navigate('/drink-items')}
              data-testid="drink-items-card"
            >
              <CardHeader>
                <div className="w-14 h-14 rounded-2xl bg-orange-100 flex items-center justify-center mb-4">
                  <Droplet className="w-8 h-8 text-orange-600" />
                </div>
                <CardTitle className="text-2xl">Itens do Drink</CardTitle>
                <CardDescription className="text-base">
                  Gerencie ingredientes, aditivos e componentes dos seus drinks
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full btn-primary text-white" data-testid="manage-items-button">
                  Gerenciar Itens
                </Button>
              </CardContent>
            </Card>

            <Card 
              className="card-hover cursor-pointer border-2 border-transparent hover:border-orange-200"
              onClick={() => navigate('/drinks')}
              data-testid="drinks-card"
            >
              <CardHeader>
                <div className="w-14 h-14 rounded-2xl bg-orange-100 flex items-center justify-center mb-4">
                  <ChefHat className="w-8 h-8 text-orange-600" />
                </div>
                <CardTitle className="text-2xl">Drinks</CardTitle>
                <CardDescription className="text-base">
                  Cadastre e gerencie suas receitas completas de drinks
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full btn-primary text-white" data-testid="manage-drinks-button">
                  Gerenciar Drinks
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;