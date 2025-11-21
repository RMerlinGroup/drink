import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '@/App';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Plus, Edit, Trash2, Martini, X } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DrinksPage = () => {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [drinks, setDrinks] = useState([]);
  const [drinkItems, setDrinkItems] = useState([]);
  const [showDialog, setShowDialog] = useState(false);
  const [editingDrink, setEditingDrink] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    preparation_method: '',
    ingredients: []
  });
  const [currentIngredient, setCurrentIngredient] = useState({
    item_id: '',
    quantity: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [drinksRes, itemsRes] = await Promise.all([
        axios.get(`${API}/drinks`, { withCredentials: true }),
        axios.get(`${API}/drink-items`, { withCredentials: true })
      ]);
      setDrinks(drinksRes.data);
      setDrinkItems(itemsRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
      if (error.response?.status === 401) {
        await logout();
        navigate('/');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.ingredients.length === 0) {
      toast.error('Adicione pelo menos um ingrediente');
      return;
    }
    
    try {
      const payload = {
        ...formData,
        price: parseFloat(formData.price)
      };
      
      if (editingDrink) {
        await axios.put(
          `${API}/drinks/${editingDrink.id}`,
          payload,
          { withCredentials: true }
        );
        toast.success('Drink atualizado com sucesso!');
      } else {
        await axios.post(`${API}/drinks`, payload, { withCredentials: true });
        toast.success('Drink criado com sucesso!');
      }
      
      setShowDialog(false);
      setEditingDrink(null);
      resetForm();
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao salvar drink');
    }
  };

  const handleEdit = (drink) => {
    setEditingDrink(drink);
    setFormData({
      name: drink.name,
      price: drink.price.toString(),
      preparation_method: drink.preparation_method,
      ingredients: drink.ingredients
    });
    setShowDialog(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este drink?')) return;
    
    try {
      await axios.delete(`${API}/drinks/${id}`, { withCredentials: true });
      toast.success('Drink excluído com sucesso!');
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao excluir drink');
    }
  };

  const addIngredient = () => {
    if (!currentIngredient.item_id || !currentIngredient.quantity) {
      toast.error('Selecione um item e informe a quantidade');
      return;
    }
    
    setFormData({
      ...formData,
      ingredients: [
        ...formData.ingredients,
        {
          item_id: currentIngredient.item_id,
          quantity: parseFloat(currentIngredient.quantity)
        }
      ]
    });
    setCurrentIngredient({ item_id: '', quantity: '' });
  };

  const removeIngredient = (index) => {
    setFormData({
      ...formData,
      ingredients: formData.ingredients.filter((_, i) => i !== index)
    });
  };

  const resetForm = () => {
    setFormData({
      name: '',
      price: '',
      preparation_method: '',
      ingredients: []
    });
    setCurrentIngredient({ item_id: '', quantity: '' });
  };

  const openNewDialog = () => {
    setEditingDrink(null);
    resetForm();
    setShowDialog(true);
  };

  const getItemName = (itemId) => {
    const item = drinkItems.find(i => i.id === itemId);
    return item ? item.name : 'Item não encontrado';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-orange-100">
      {/* Header */}
      <header className="bg-white border-b border-orange-200">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/dashboard')}
              data-testid="back-button"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
                <Martini className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-xl font-bold gradient-text">Drinks</h1>
            </div>
          </div>
          
          <Button 
            onClick={openNewDialog}
            data-testid="add-drink-button"
            className="btn-primary text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Novo Drink
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="container mx-auto px-6 py-12">
        <div className="max-w-6xl mx-auto">
          {drinks.length === 0 ? (
            <div className="text-center py-20" data-testid="empty-state">
              <div className="w-24 h-24 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-6">
                <Plus className="w-12 h-12 text-orange-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Nenhum drink cadastrado</h3>
              <p className="text-gray-600 mb-6">Comece criando suas receitas de drinks</p>
              <Button onClick={openNewDialog} className="btn-primary text-white">
                Adicionar Primeiro Drink
              </Button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6" data-testid="drinks-list">
              {drinks.map((drink) => (
                <Card key={drink.id} className="card-hover" data-testid={`drink-card-${drink.id}`}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-2xl font-bold text-gray-900 mb-2" data-testid={`drink-name-${drink.id}`}>
                          {drink.name}
                        </h3>
                        <p className="text-2xl font-bold text-orange-600" data-testid={`drink-price-${drink.id}`}>
                          R$ {drink.price.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="mb-4">
                      <h4 className="font-medium text-gray-900 mb-2">Ingredientes:</h4>
                      <ul className="space-y-1" data-testid={`drink-ingredients-${drink.id}`}>
                        {drink.ingredients.map((ing, idx) => (
                          <li key={idx} className="text-sm text-gray-600">
                            • {getItemName(ing.item_id)} - {ing.quantity}
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div className="mb-4">
                      <h4 className="font-medium text-gray-900 mb-2">Modo de Preparo:</h4>
                      <p className="text-sm text-gray-600 whitespace-pre-wrap" data-testid={`drink-preparation-${drink.id}`}>
                        {drink.preparation_method}
                      </p>
                    </div>
                    
                    <div className="flex gap-2 mt-4">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1"
                        onClick={() => handleEdit(drink)}
                        data-testid={`edit-drink-${drink.id}`}
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Editar
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        className="flex-1"
                        onClick={() => handleDelete(drink.id)}
                        data-testid={`delete-drink-${drink.id}`}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Excluir
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="drink-dialog" aria-describedby="drink-form-description">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title">
              {editingDrink ? 'Editar Drink' : 'Novo Drink'}
            </DialogTitle>
            <p id="drink-form-description" className="sr-only">Formulário para cadastro e edição de drinks com ingredientes</p>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Nome do Drink</Label>
                <Input 
                  id="name"
                  data-testid="drink-name-input"
                  placeholder="Ex: Caipirinha, Mojito..."
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="input-focus"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="price">Preço (R$)</Label>
                <Input 
                  id="price"
                  data-testid="drink-price-input"
                  type="number"
                  step="0.01"
                  placeholder="Ex: 15.00"
                  value={formData.price}
                  onChange={(e) => setFormData({...formData, price: e.target.value})}
                  className="input-focus"
                  required
                />
              </div>
            </div>
            
            <div>
              <Label>Ingredientes</Label>
              <div className="flex gap-2 mb-2">
                <Select 
                  value={currentIngredient.item_id}
                  onValueChange={(value) => setCurrentIngredient({...currentIngredient, item_id: value})}
                >
                  <SelectTrigger className="flex-1" data-testid="ingredient-select">
                    <SelectValue placeholder="Selecione um item" />
                  </SelectTrigger>
                  <SelectContent className="z-[100]">
                    {drinkItems.map((item) => (
                      <SelectItem key={item.id} value={item.id} data-testid={`ingredient-option-${item.id}`}>
                        {item.name} ({item.is_ml ? 'ml' : 'descritivo'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Input 
                  type="number"
                  step="0.01"
                  placeholder="Quantidade"
                  data-testid="ingredient-quantity-input"
                  value={currentIngredient.quantity}
                  onChange={(e) => setCurrentIngredient({...currentIngredient, quantity: e.target.value})}
                  className="w-32 input-focus"
                />
                
                <Button 
                  type="button" 
                  onClick={addIngredient}
                  data-testid="add-ingredient-button"
                  className="btn-primary text-white"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              
              {formData.ingredients.length > 0 && (
                <div className="space-y-2 p-4 bg-gray-50 rounded-lg" data-testid="ingredients-list">
                  {formData.ingredients.map((ing, idx) => (
                    <div key={idx} className="flex items-center justify-between" data-testid={`ingredient-item-${idx}`}>
                      <span className="text-sm">
                        {getItemName(ing.item_id)} - {ing.quantity}
                      </span>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm"
                        onClick={() => removeIngredient(idx)}
                        data-testid={`remove-ingredient-${idx}`}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div>
              <Label htmlFor="preparation_method">Modo de Preparo</Label>
              <Textarea 
                id="preparation_method"
                data-testid="drink-preparation-input"
                placeholder="Descreva o passo a passo para preparar este drink..."
                value={formData.preparation_method}
                onChange={(e) => setFormData({...formData, preparation_method: e.target.value})}
                className="input-focus min-h-[120px]"
                required
              />
            </div>
            
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowDialog(false)}
                data-testid="cancel-button"
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                className="btn-primary text-white"
                data-testid="save-button"
              >
                {editingDrink ? 'Atualizar' : 'Criar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DrinksPage;