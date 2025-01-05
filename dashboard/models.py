# models.py
from django.db import models
from django.core.validators import FileExtensionValidator
import pandas as pd
import numpy as np
import os

class Dataset(models.Model):
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    file = models.FileField(
        upload_to='datasets/',
        validators=[FileExtensionValidator(allowed_extensions=['csv'])]
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)
    columns = models.JSONField(default=dict)
    n_rows = models.IntegerField(default=0)
    n_columns = models.IntegerField(default=0)

    def save(self, *args, **kwargs):
        # First save to ensure file is stored
        super().save(*args, **kwargs)
        
        # Now the file exists and we can process it
        if self.file:
            try:
                df = pd.read_csv(self.file.path)
                self.n_rows, self.n_columns = df.shape
                
                # Store column types
                numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
                categorical_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
                
                self.columns = {
                    'numeric': numeric_cols,
                    'categorical': categorical_cols,
                    'all': df.columns.tolist()
                }
                
                # Save again with the updated information
                super().save(*args, **kwargs)
            except Exception as e:
                # If there's an error processing the file, delete it and raise the error
                if os.path.exists(self.file.path):
                    os.remove(self.file.path)
                raise Exception(f"Error processing CSV file: {str(e)}")

    def __str__(self):
        return f"{self.name} ({self.n_rows} rows, {self.n_columns} cols)"