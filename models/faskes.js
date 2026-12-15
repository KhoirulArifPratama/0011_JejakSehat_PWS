module.exports = (sequelize, DataTypes) => {
  const Faskes = sequelize.define("Faskes", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    nama: {
      type: DataTypes.STRING(150),
      allowNull: false
    },
    jenis: {
      type: DataTypes.STRING(30),
      allowNull: false
    },
    alamat: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    kota: {
      type: DataTypes.STRING(80),
      allowNull: true
    },
    telepon: {
      type: DataTypes.STRING(20),
      allowNull: true
    }
  }, {
    tableName: "faskes",
    timestamps: false,
    indexes: [
      {
        unique: true,
        fields: ["nama", "kota"],
        name: "faskes_nama_kota_unique"
      }
    ]
  });

  Faskes.associate = (models) => {
    Faskes.hasMany(models.Kunjungan, {
      foreignKey: "faskes_id",
      as: "kunjungan",
      onDelete: "RESTRICT"
    });
  };

  return Faskes;
};
