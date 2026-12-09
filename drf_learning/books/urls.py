from django.urls import path
from django.views.generic import TemplateView
from .views import BookListView, BookDetailView

urlpatterns = [
    path('books/', BookListView.as_view(), name='book-list'),
    path('books/<int:pk>/', BookDetailView.as_view(), name='book-detail'),
    path('', TemplateView.as_view(template_name='books/index.html'), name='book-home'),
]