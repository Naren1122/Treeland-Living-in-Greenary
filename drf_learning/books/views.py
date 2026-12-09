# import json 
# from django.http import httpResponse, JsonResponse
# from django.utils.decorators import method_decorator
# from django.views import View
# from django.views.decorators.csrf import csrf_exempt
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import Book
from .serializers import BookSerializers

# def serialize_book(book):
#     return {
#         "id" : book.id,
#         "title" : book.title,
#         "author" : book.author,
#         "price" : book.price,
#     }

# def parse_book_data(body):
#     try:
#         data = json.loads(body)
#     except json.JSONDecodeError:
#         raise ValueError("Invalid JSON") 
    
#     errors = {}
#     for field in ("title", "author", "price"):
#         if field not in data or data[field] in ("", None):
#             errors[field] = ["This field is required."]

#     if "price" in data and not isinstance(data["price"], int):
#         errors["price"] = ["A valid integer is required."]

#     if errors:
#         return None, errors
#     return data, None    

# @method_decorator(csrf_exempt, name="dispatch")
class BookListView(APIView): #(view):
    # READ ALL (GET /books/)
    def get(self, request):
        #  if request.method == 'GET':
        #  books = list(Book.objects.values("id", "title", "author", "price"))
        # return JsonResponse(books, safe=False)
        books = Book.objects.all()
        serializer = BookSerializers(books, many=True)
        return Response(serializer.data)


    # CREATE (POST /books/)
    # def post(self, request):
    #     data, errors = parse_book_data(request.body)
    #     if errors:
    #         return JsonResponse(errors, status=400)
    #  book = Book.objects.create(
    #         title=data["title"],
    #         author=data["author"],
    #         price=data["price"],
    #     )
    #     return JsonResponse(serialize_book(book), status=201)


    def post(self, request):
        serializer = BookSerializers(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# @method_decorator(csrf_exempt, name="dispatch")
class BookDetailView(APIView): #(View):
    # READ ONE (GET /books/<pk>/)
    def get(self, request, pk):
        book = get_object_or_404(Book, pk=pk)
        # return JsonResponse(serialize_book(book))
        serializer = BookSerializers(book)
        return Response(serializer.data)

    # UPDATE (PUT /books/<pk>/)
    def put(self, request, pk):
        book = get_object_or_404(Book, pk=pk)
        # data, errors = parse_book_data(request.body)
        # if errors:
        #     return JsonResponse(errors, status=400)
        #  book.title = data["title"]
        # book.author = data["author"]
        # book.price = data["price"]
        # book.save()
        # return JsonResponse(serialize_book(book))
        serializer = BookSerializers(book, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # DELETE (DELETE /books/<pk>/)
    def delete(self, request, pk):
        book = get_object_or_404(Book, pk=pk)
        book.delete()
        # return HttpResponse(status=204)
        return Response(status=status.HTTP_204_NO_CONTENT)