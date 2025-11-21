import React, { useState, useContext } from 'react';
import { AuthContext } from '@/App';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Martini, Droplet, ChefHat, Sparkles } from 'lucide-react';

const LandingPage = () => {
  const { login, register } = useContext(AuthContext);
  const [showAuth, setShowAuth] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '', name: '' });

  const handleLogin = async (e) => {
    e.preventDefault();
    const success = await login(formData.email, formData.password);
    if (success) setShowAuth(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    const success = await register(formData.email, formData.password, formData.name);
    if (success) setShowAuth(false);
  };

  const handleGoogleLogin = () => {
    const redirectUrl = encodeURIComponent(`${window.location.origin}/dashboard`);
    window.location.href = `https://auth.emergentagent.com/?redirect=${redirectUrl}`;
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-50 via-white to-orange-100"></div>
      
      {/* Decorative circles */}
      <div className="absolute top-20 right-20 w-96 h-96 bg-orange-200 rounded-full blur-3xl opacity-30"></div>
      <div className="absolute bottom-20 left-20 w-96 h-96 bg-orange-300 rounded-full blur-3xl opacity-20"></div>

      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <header className="container mx-auto px-6 py-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
              <Martini className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold gradient-text">Drink Maker Delivery</h1>
          </div>
          <Button 
            onClick={() => setShowAuth(true)}
            data-testid="login-button"
            className="btn-primary text-white px-8 py-2 rounded-full font-medium"
          >
            Entrar
          </Button>
        </header>

        {/* Hero */}
        <section className="container mx-auto px-6 py-20 text-center">
          <div className="max-w-4xl mx-auto space-y-8">
            <h2 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-tight">
              Crie e Gerencie Seus
              <span className="gradient-text block mt-2">Drinks Perfeitos</span>
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto">
              Organize ingredientes, cadastre receitas e controle seu delivery de drinks de forma profissional
            </p>
            <Button 
              onClick={() => setShowAuth(true)}
              data-testid="get-started-button"
              className="btn-primary text-white px-12 py-6 text-lg rounded-full font-medium"
            >
              Começar Agora
            </Button>
          </div>
        </section>

        {/* Features */}
        <section className="container mx-auto px-6 py-20">
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <div className="glass-effect rounded-3xl p-8 card-hover border border-orange-100">
              <div className="w-16 h-16 rounded-2xl bg-orange-100 flex items-center justify-center mb-6">
                <Droplet className="w-8 h-8 text-orange-600" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-gray-800">Cadastro de Ingredientes</h3>
              <p className="text-gray-600">
                Organize todos os itens do seu drink com nome, identificação e unidade de medida (ml ou descritivo)
              </p>
            </div>

            <div className="glass-effect rounded-3xl p-8 card-hover border border-orange-100">
              <div className="w-16 h-16 rounded-2xl bg-orange-100 flex items-center justify-center mb-6">
                <ChefHat className="w-8 h-8 text-orange-600" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-gray-800">Receitas Completas</h3>
              <p className="text-gray-600">
                Cadastre drinks com ingredientes, quantidades, preços e métodos detalhados de preparo
              </p>
            </div>

            <div className="glass-effect rounded-3xl p-8 card-hover border border-orange-100">
              <div className="w-16 h-16 rounded-2xl bg-orange-100 flex items-center justify-center mb-6">
                <Sparkles className="w-8 h-8 text-orange-600" />
              </div>
              <h3 className="text-2xl font-bold mb-4 text-gray-800">Gestão Completa</h3>
              <p className="text-gray-600">
                Edite, atualize e exclua drinks e ingredientes com total controle e facilidade
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Auth Dialog */}
      <Dialog open={showAuth} onOpenChange={setShowAuth}>
        <DialogContent className="sm:max-w-md" data-testid="auth-dialog" aria-describedby="auth-description">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">Bem-vindo!</DialogTitle>
            <p id="auth-description" className="sr-only">Faça login ou cadastre-se para acessar o sistema</p>
          </DialogHeader>
          
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login" data-testid="tab-login">Entrar</TabsTrigger>
              <TabsTrigger value="register" data-testid="tab-register">Cadastrar</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login" data-testid="login-form">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label htmlFor="login-email">Email</Label>
                  <Input 
                    id="login-email"
                    data-testid="login-email"
                    type="email" 
                    placeholder="seu@email.com"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="input-focus"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="login-password">Senha</Label>
                  <Input 
                    id="login-password"
                    data-testid="login-password"
                    type="password" 
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    className="input-focus"
                    required
                  />
                </div>
                <Button 
                  type="submit" 
                  data-testid="login-submit"
                  className="w-full btn-primary text-white"
                >
                  Entrar
                </Button>
              </form>
              
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Ou</span>
                </div>
              </div>
              
              <Button 
                type="button" 
                onClick={handleGoogleLogin}
                data-testid="google-login-button"
                variant="outline" 
                className="w-full btn-secondary"
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continuar com Google
              </Button>
            </TabsContent>
            
            <TabsContent value="register" data-testid="register-form">
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <Label htmlFor="register-name">Nome</Label>
                  <Input 
                    id="register-name"
                    data-testid="register-name"
                    type="text" 
                    placeholder="Seu nome"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="input-focus"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="register-email">Email</Label>
                  <Input 
                    id="register-email"
                    data-testid="register-email"
                    type="email" 
                    placeholder="seu@email.com"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="input-focus"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="register-password">Senha</Label>
                  <Input 
                    id="register-password"
                    data-testid="register-password"
                    type="password" 
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    className="input-focus"
                    required
                  />
                </div>
                <Button 
                  type="submit" 
                  data-testid="register-submit"
                  className="w-full btn-primary text-white"
                >
                  Criar Conta
                </Button>
              </form>
              
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Ou</span>
                </div>
              </div>
              
              <Button 
                type="button" 
                onClick={handleGoogleLogin}
                data-testid="google-register-button"
                variant="outline" 
                className="w-full btn-secondary"
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Cadastrar com Google
              </Button>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LandingPage;