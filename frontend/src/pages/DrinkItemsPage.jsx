import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '@/App';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Plus, Edit, Trash2, Martini } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DrinkItemsPage = () => {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [showDialog, setShowDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    identification_number: '',
    is_ml: true
  });

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    try {
      const response = await axios.get(`${API}/drink-items`, { withCredentials: true });
      setItems(response.data);
    } catch (error) {
      console.error('Error loading items:', error);
      if (error.response?.status === 401) {
        await logout();
        navigate('/');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingItem) {
        await axios.put(
          `${API}/drink-items/${editingItem.id}`,
          formData,
          { withCredentials: true }
        );
        toast.success('Item atualizado com sucesso!');
      } else {
        await axios.post(`${API}/drink-items`, formData, { withCredentials: true });
        toast.success('Item criado com sucesso!');
      }
      
      setShowDialog(false);
      setEditingItem(null);
      setFormData({ name: '', identification_number: '', is_ml: true });
      loadItems();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao salvar item');
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      identification_number: item.identification_number,
      is_ml: item.is_ml
    });
    setShowDialog(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Tem certeza que deseja excluir este item?')) return;
    
    try {
      await axios.delete(`${API}/drink-items/${id}`, { withCredentials: true });
      toast.success('Item excluído com sucesso!');
      loadItems();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao excluir item');
    }
  };

  const openNewDialog = () => {
    setEditingItem(null);
    setFormData({ name: '', identification_number: '', is_ml: true });
    setShowDialog(true);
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
              <h1 className="text-xl font-bold gradient-text">Itens do Drink</h1>
            </div>
          </div>
          
          <Button 
            onClick={openNewDialog}
            data-testid="add-item-button"
            className="btn-primary text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Novo Item
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="container mx-auto px-6 py-12">
        <div className="max-w-6xl mx-auto">
          {items.length === 0 ? (
            <div className="text-center py-20" data-testid="empty-state">
              <div className="w-24 h-24 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-6">
                <Plus className="w-12 h-12 text-orange-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Nenhum item cadastrado</h3>
              <p className="text-gray-600 mb-6">Comece adicionando ingredientes para seus drinks</p>
              <Button onClick={openNewDialog} className="btn-primary text-white">
                Adicionar Primeiro Item
              </Button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="items-list">
              {items.map((item) => (
                <Card key={item.id} className="card-hover" data-testid={`item-card-${item.id}`}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 mb-1" data-testid={`item-name-${item.id}`}>
                          {item.name}
                        </h3>
                        <p className="text-sm text-gray-500" data-testid={`item-id-${item.id}`}>
                          ID: {item.identification_number}
                        </p>
                      </div>
                      <span 
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          item.is_ml ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                        }`}
                        data-testid={`item-type-${item.id}`}
                      >
                        {item.is_ml ? 'ml' : 'Descritivo'}
                      </span>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="flex-1"
                        onClick={() => handleEdit(item)}
                        data-testid={`edit-item-${item.id}`}
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Editar
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        className="flex-1"
                        onClick={() => handleDelete(item.id)}
                        data-testid={`delete-item-${item.id}`}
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
        <DialogContent data-testid="item-dialog" aria-describedby="item-form-description">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title">
              {editingItem ? 'Editar Item' : 'Novo Item'}
            </DialogTitle>
            <p id="item-form-description" className="sr-only">Formulário para cadastro e edição de itens do drink</p>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Nome do Item</Label>
              <Input 
                id="name"
                data-testid="item-name-input"
                placeholder="Ex: Vodka, Limão, Açúcar..."
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="input-focus"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="identification_number">Número de Identificação</Label>
              <Input 
                id="identification_number"
                data-testid="item-id-input"
                placeholder="Ex: 001, VDK-01..."
                value={formData.identification_number}
                onChange={(e) => setFormData({...formData, identification_number: e.target.value})}
                className="input-focus"
                required
              />
            </div>
            
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <Label htmlFor="is_ml" className="text-base font-medium">Unidade de Medida</Label>
                <p className="text-sm text-gray-500 mt-1">
                  {formData.is_ml ? 'Medido em mililitros (ml)' : 'Item descritivo'}
                </p>
              </div>
              <Switch 
                id="is_ml"
                data-testid="item-is-ml-switch"
                checked={formData.is_ml}
                onCheckedChange={(checked) => setFormData({...formData, is_ml: checked})}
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
                {editingItem ? 'Atualizar' : 'Criar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DrinkItemsPage;