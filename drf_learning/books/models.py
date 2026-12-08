from django.db import models

class Book(models.Model):
    title = models.CharField(max_length = 200)
    author = models.CharField(max_length = 200)
    price = models.IntegerField()

    def __str__(self):
        return self.title
# without def __str__ it will return Book object(1) instead of title : "Life"